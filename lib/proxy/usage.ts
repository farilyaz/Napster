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
    seat_limit?: number | null;
};

type AccessGrantRow = {
    id: string;
    account_kind: "individual" | "organization";
    profile_id: string | null;
    organization_id: string | null;
    status: string;
    seat_limit: number | null;
    usage_budget_cents: number | string | null;
    usage_used_cents: number | string | null;
    period_start: string | null;
    period_end: string | null;
    created_at: string;
};

export type ProxyQuotaReason =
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

    const [individualGrantResult, organizationResult, membershipResult, organizationGrantResult] = await Promise.all([
        activeIndividualGrant(admin, profileId),
        session.organization_id ? organizationById(admin, session.organization_id) : Promise.resolve({ data: null, error: null }),
        session.organization_id ? activeMembership(admin, session.organization_id, profileId) : Promise.resolve({ data: null, error: null }),
        session.organization_id ? activeOrganizationGrant(admin, session.organization_id) : Promise.resolve({ data: null, error: null }),
    ]);

    if (individualGrantResult.error || organizationGrantResult.error) {
        console.error("Nap proxy access grant lookup failed", redactSupabaseError(individualGrantResult.error || organizationGrantResult.error));
        return { allowed: false, reason: "access_lookup_failed" as ProxyQuotaReason };
    }

    if (membershipResult.error) {
        console.error("Nap proxy membership lookup failed", redactSupabaseError(membershipResult.error));
        return { allowed: false, reason: "membership_lookup_failed" as ProxyQuotaReason };
    }

    if (organizationResult.error) {
        console.error("Nap proxy organization lookup failed", redactSupabaseError(organizationResult.error));
        return { allowed: false, reason: "organization_lookup_failed" as ProxyQuotaReason };
    }

    const individualGrant = individualGrantResult.data || null;
    const orgGrant = organizationGrantResult.data || null;
    const membership = membershipResult.data || null;
    const organization = organizationResult.data || null;

    let grant = null as AccessGrantRow | null;
    let membershipId: string | null = null;
    if (orgGrant && membership) {
        grant = orgGrant;
        membershipId = membership.id;
    } else if (individualGrant) {
        grant = individualGrant;
    } else if (session.organization_id && !membership) {
        return { allowed: false, reason: "membership_required" as ProxyQuotaReason };
    } else {
        return { allowed: false, reason: "access_required" as ProxyQuotaReason };
    }

    if (grant.account_kind === "organization" && grant.seat_limit) {
        const seatCount = await activeSeatCount(admin, grant.organization_id || "");
        if (seatCount.error) {
            console.error("Nap proxy organization seat lookup failed", redactSupabaseError(seatCount.error));
            return { allowed: false, reason: "membership_lookup_failed" as ProxyQuotaReason };
        }
        if ((seatCount.count || 0) > grant.seat_limit) {
            return { allowed: false, reason: "seat_limit_exceeded" as ProxyQuotaReason };
        }
    }

    const budgetCents = readNumeric(grant.usage_budget_cents);
    const usedCents = readNumeric(grant.usage_used_cents);
    if (budgetCents <= 0 || usedCents >= budgetCents) {
        return { allowed: false, reason: "quota_exhausted" as ProxyQuotaReason };
    }

    return {
        allowed: true,
        reason: null,
        accountKind: grant.account_kind,
        accessGrantId: grant.id,
        profileId,
        organizationId: grant.account_kind === "organization" ? grant.organization_id : null,
        organizationMemberId: membershipId,
        seatLimit: grant.seat_limit || organization?.seat_limit || null,
        budgetCents,
        usedCents,
        remainingCents: Math.max(budgetCents - usedCents, 0),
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

function activeIndividualGrant(admin: SupabaseAdmin, profileId: string) {
    return admin
        .from("access_grants")
        .select("id, account_kind, profile_id, organization_id, status, seat_limit, usage_budget_cents, usage_used_cents, period_start, period_end, created_at")
        .eq("account_kind", "individual")
        .eq("profile_id", profileId)
        .eq("status", "active")
        .or(`period_start.is.null,period_start.lte.${new Date().toISOString()}`)
        .or(`period_end.is.null,period_end.gt.${new Date().toISOString()}`)
        .order("period_end", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle<AccessGrantRow>();
}

function activeOrganizationGrant(admin: SupabaseAdmin, organizationId: string) {
    return admin
        .from("access_grants")
        .select("id, account_kind, profile_id, organization_id, status, seat_limit, usage_budget_cents, usage_used_cents, period_start, period_end, created_at")
        .eq("account_kind", "organization")
        .eq("organization_id", organizationId)
        .eq("status", "active")
        .or(`period_start.is.null,period_start.lte.${new Date().toISOString()}`)
        .or(`period_end.is.null,period_end.gt.${new Date().toISOString()}`)
        .order("period_end", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle<AccessGrantRow>();
}

function activeMembership(admin: SupabaseAdmin, organizationId: string, profileId: string) {
    return admin
        .from("organization_members")
        .select("id")
        .eq("organization_id", organizationId)
        .eq("profile_id", profileId)
        .eq("is_active", true)
        .maybeSingle<{ id: string }>();
}

function organizationById(admin: SupabaseAdmin, organizationId: string) {
    return admin
        .from("organizations")
        .select("id, seat_limit")
        .eq("id", organizationId)
        .maybeSingle<OrganizationRow>();
}

function activeSeatCount(admin: SupabaseAdmin, organizationId: string) {
    return admin
        .from("organization_members")
        .select("id", { count: "exact", head: true })
        .eq("organization_id", organizationId)
        .eq("is_active", true);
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
