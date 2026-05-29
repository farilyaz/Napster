import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { calculateUsageCost, lookupModelPricing, usageFromOpenAiResponse, type OpenAiUsageBreakdown } from "@/lib/proxy/pricing";

type SupabaseAdmin = ReturnType<typeof createSupabaseAdminClient>;

export type ProxyUsageInput = {
    profileId: string;
    cliSessionId: string;
    modelSlug: string;
    upstreamModel: string;
    reasoningEffort: string | null;
    usage: OpenAiUsageBreakdown;
    status: "success" | "error";
    durationMs: number;
    requestId: string | null;
    metadata?: Record<string, unknown>;
};

type CliSessionRow = {
    id: string;
    profile_id: string;
    organization_id: string | null;
    revoked_at: string | null;
    status: string | null;
};

type OrganizationRow = {
    id: string;
    usage_budget_cents: number | string | null;
    usage_used_cents: number | string | null;
};

type SubscriptionRow = {
    id: string;
    amount_cents: number | null;
};

export type ProxyQuotaReason =
    | "session_lookup_failed"
    | "session_not_found"
    | "session_revoked"
    | "organization_required"
    | "membership_lookup_failed"
    | "membership_required"
    | "organization_lookup_failed"
    | "subscription_lookup_failed"
    | "subscription_required"
    | "quota_exhausted"
    | "quota_lookup_failed";

export async function hasProxyQuota(admin: SupabaseAdmin, profileId: string, cliSessionId: string) {
    const { data: session, error: sessionError } = await admin
        .from("cli_sessions")
        .select("id, profile_id, organization_id, revoked_at, status")
        .eq("id", cliSessionId)
        .maybeSingle<CliSessionRow>();

    if (sessionError) {
        console.error("Nap proxy session quota lookup failed", redactSupabaseError(sessionError));
        return { allowed: false, reason: "session_lookup_failed" as ProxyQuotaReason };
    }
    if (!session || session.profile_id !== profileId) {
        return { allowed: false, reason: "session_not_found" as ProxyQuotaReason };
    }
    if (session.revoked_at || session.status === "revoked") {
        return { allowed: false, reason: "session_revoked" as ProxyQuotaReason };
    }
    if (!session.organization_id) {
        return { allowed: false, reason: "organization_required" as ProxyQuotaReason };
    }

    const { data: membership, error: membershipError } = await admin
        .from("organization_members")
        .select("id")
        .eq("organization_id", session.organization_id)
        .eq("profile_id", profileId)
        .eq("is_active", true)
        .maybeSingle<{ id: string }>();

    if (membershipError) {
        console.error("Nap proxy membership quota lookup failed", redactSupabaseError(membershipError));
        return { allowed: false, reason: "membership_lookup_failed" as ProxyQuotaReason };
    }
    if (!membership) {
        return { allowed: false, reason: "membership_required" as ProxyQuotaReason };
    }

    const [organizationResult, subscriptionResult] = await Promise.all([
        admin
            .from("organizations")
            .select("id, usage_budget_cents, usage_used_cents")
            .eq("id", session.organization_id)
            .maybeSingle<OrganizationRow>(),
        admin
            .from("subscriptions")
            .select("id, amount_cents")
            .eq("account_kind", "organization")
            .eq("organization_id", session.organization_id)
            .in("status", ["active", "trialing"])
            .order("current_period_end", { ascending: false, nullsFirst: false })
            .limit(1)
            .maybeSingle<SubscriptionRow>(),
    ]);

    if (organizationResult.error) {
        console.error("Nap proxy organization quota lookup failed", redactSupabaseError(organizationResult.error));
        return { allowed: false, reason: "organization_lookup_failed" as ProxyQuotaReason };
    }
    if (subscriptionResult.error) {
        console.error("Nap proxy subscription quota lookup failed", redactSupabaseError(subscriptionResult.error));
        return { allowed: false, reason: "subscription_lookup_failed" as ProxyQuotaReason };
    }
    if (!subscriptionResult.data) {
        return { allowed: false, reason: "subscription_required" as ProxyQuotaReason };
    }

    const budgetCents = readNumeric(organizationResult.data?.usage_budget_cents) || Number(subscriptionResult.data.amount_cents || 0);
    const usedCents = readNumeric(organizationResult.data?.usage_used_cents);
    if (budgetCents <= 0 || usedCents >= budgetCents) {
        return { allowed: false, reason: "quota_exhausted" as ProxyQuotaReason };
    }

    return { allowed: true, reason: null, organizationId: session.organization_id };
}

export async function assertModelPricingConfigured(
    admin: SupabaseAdmin,
    upstreamModel: string
) {
    const pricing = await lookupModelPricing(admin, upstreamModel, {
        inputTokens: 0,
        cachedInputTokens: 0,
        uncachedInputTokens: 0,
        outputTokens: 0,
        reasoningOutputTokens: 0,
        totalTokens: 0,
    });
    return Boolean(pricing);
}

export async function recordProxyUsage(admin: SupabaseAdmin, usage: ProxyUsageInput) {
    const pricing = await lookupModelPricing(admin, usage.upstreamModel, usage.usage);
    if (!pricing) {
        throw new Error("pricing_not_configured");
    }

    const cost = calculateUsageCost(usage.usage, pricing);
    const payload = {
        cli_session_id: usage.cliSessionId,
        public_model_slug: usage.modelSlug,
        upstream_model: usage.upstreamModel,
        model_name: usage.modelSlug,
        reasoning_effort: usage.reasoningEffort,
        input_tokens: usage.usage.inputTokens,
        output_tokens: usage.usage.outputTokens,
        cached_input_tokens: usage.usage.cachedInputTokens,
        uncached_input_tokens: usage.usage.uncachedInputTokens,
        reasoning_output_tokens: usage.usage.reasoningOutputTokens,
        exact_total_tokens: usage.usage.totalTokens,
        billable_tokens: usage.usage.totalTokens,
        provider_cost_cents: cost.providerCostCents,
        billable_cost_cents: cost.billableCostCents,
        pricing_id: cost.pricingId,
        retail_multiplier: cost.retailMultiplier,
        request_id: usage.requestId,
        idempotency_key: usage.requestId ? `${usage.cliSessionId}:${usage.requestId}` : null,
        duration_ms: usage.durationMs,
        status: usage.status === "success" ? "completed" : "failed",
        metadata: {
            currency: cost.currency,
            upstream_request_id: usage.requestId,
            ...usage.metadata,
        },
    };

    const { data, error } = await admin
        .rpc("record_proxy_usage_atomic", { payload })
        .single();

    if (error) {
        throw new Error(error.message || "usage_record_failed");
    }

    return data;
}

export { usageFromOpenAiResponse };

function readNumeric(value: unknown) {
    const parsed = typeof value === "number" ? value : typeof value === "string" ? Number(value) : 0;
    return Number.isFinite(parsed) ? parsed : 0;
}

function redactSupabaseError(error: unknown) {
    if (!error || typeof error !== "object") return { message: String(error) };
    const record = error as { code?: string; message?: string; details?: string; hint?: string };
    return {
        code: record.code,
        message: record.message,
        details: record.details,
        hint: record.hint,
    };
}
