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

export type ProxyQuotaReason =
    | "access_schema_missing"
    | "session_lookup_failed"
    | "session_not_found"
    | "session_revoked"
    | "access_required"
    | "membership_lookup_failed"
    | "membership_required"
    | "organization_lookup_failed"
    | "access_lookup_failed"
    | "seat_limit_exceeded"
    | "quota_exhausted"
    | "quota_lookup_failed";

type ProxyAccessResolution = {
    allowed?: boolean;
    reason?: ProxyQuotaReason | null;
    accountKind?: "individual" | "organization" | null;
    accessGrantId?: string | null;
    organizationId?: string | null;
    organizationMemberId?: string | null;
    seatLimit?: number | string | null;
    budgetCents?: number | string | null;
    usedCents?: number | string | null;
    remainingCents?: number | string | null;
    diagnostics?: Record<string, unknown> | null;
};

export async function hasProxyQuota(admin: SupabaseAdmin, profileId: string, cliSessionId: string) {
    const { data, error } = await admin
        .rpc("resolve_proxy_access", {
            target_profile_id: profileId,
            target_cli_session_id: cliSessionId,
        })
        .single<ProxyAccessResolution>();

    if (error) {
        const reason = reasonFromAccessResolverError(error);
        console.error("Nap proxy access resolver failed", {
            reason,
            ...redactSupabaseError(error),
        });
        return { allowed: false, reason };
    }

    if (!data || typeof data !== "object") {
        return { allowed: false, reason: "access_lookup_failed" as ProxyQuotaReason };
    }

    if (!data.allowed) {
        return {
            allowed: false,
            reason: data.reason || "access_required",
            diagnostics: data.diagnostics || null,
        };
    }

    return {
        allowed: true,
        reason: null,
        accountKind: data.accountKind || null,
        accessGrantId: data.accessGrantId || null,
        profileId,
        organizationId: data.organizationId || null,
        organizationMemberId: data.organizationMemberId || null,
        seatLimit: readOptionalNumber(data.seatLimit),
        budgetCents: readNumeric(data.budgetCents),
        usedCents: readNumeric(data.usedCents),
        remainingCents: readNumeric(data.remainingCents),
        diagnostics: data.diagnostics || null,
    };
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

function readOptionalNumber(value: unknown) {
    if (value === null || value === undefined) return null;
    return readNumeric(value);
}

function reasonFromAccessResolverError(error: unknown): ProxyQuotaReason {
    if (!error || typeof error !== "object") return "access_lookup_failed";
    const record = error as { code?: string; message?: string; details?: string; hint?: string };
    const text = `${record.code || ""} ${record.message || ""} ${record.details || ""} ${record.hint || ""}`.toLowerCase();
    if (
        record.code === "PGRST202" ||
        record.code === "42883" ||
        text.includes("resolve_proxy_access") ||
        text.includes("access_grants") ||
        text.includes("does not exist") ||
        text.includes("schema cache")
    ) {
        return "access_schema_missing";
    }
    return "access_lookup_failed";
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
