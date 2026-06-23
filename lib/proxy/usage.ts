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
    providerCostCents?: number | null;
    generationId?: string | null;
    metadata?: Record<string, unknown>;
};

export type ProxyUsageReservationInput = {
    profileId: string;
    cliSessionId: string;
    modelSlug: string;
    upstreamModel: string;
    body: Record<string, unknown>;
    maxOutputTokens: number;
    requestId: string | null;
};

export type ProxyUsageReservation = {
    allowed: boolean;
    reason: ProxyQuotaReason | "reservation_denied" | null;
    reservationId: string | null;
    accessGrantId: string | null;
    estimatedBillableCostCents: number;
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
    | "pricing_not_configured"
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
    reservedCents?: number | string | null;
    remainingCents?: number | string | null;
    planName?: string | null;
    planSlug?: string | null;
    periodStart?: string | null;
    periodEnd?: string | null;
    tokenUsedTokens?: number | string | null;
    requestCount?: number | string | null;
    diagnostics?: Record<string, unknown> | null;
};

export async function hasProxyQuota(admin: SupabaseAdmin, profileId: string, cliSessionId: string) {
    const { data, error } = await admin
        .rpc("resolve_proxy_entitlement", {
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
        reservedCents: readNumeric(data.reservedCents),
        remainingCents: readNumeric(data.remainingCents),
        planName: data.planName || "Manual access",
        planSlug: data.planSlug || "manual",
        periodStart: data.periodStart || null,
        periodEnd: data.periodEnd || null,
        tokenUsedTokens: readNumeric(data.tokenUsedTokens),
        requestCount: readNumeric(data.requestCount),
        diagnostics: {
            ...(data.diagnostics || {}),
            cost_budget_ok: true,
        },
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

export async function authorizeProxyUsageReservation(
    admin: SupabaseAdmin,
    input: ProxyUsageReservationInput
): Promise<ProxyUsageReservation> {
    const estimatedUsage = estimateReservationUsage(input.body, input.maxOutputTokens);
    const pricing = await lookupModelPricing(admin, input.upstreamModel, estimatedUsage);
    if (!pricing) {
        return {
            allowed: false,
            reason: "pricing_not_configured",
            reservationId: null,
            accessGrantId: null,
            estimatedBillableCostCents: 0,
        };
    }

    const estimatedCost = calculateUsageCost(estimatedUsage, pricing);
    const payload = {
        profile_id: input.profileId,
        cli_session_id: input.cliSessionId,
        public_model_slug: input.modelSlug,
        upstream_model: input.upstreamModel,
        estimated_billable_cost_cents: estimatedCost.billableCostCents,
        idempotency_key: input.requestId ? `${input.cliSessionId}:reserve:${input.requestId}` : null,
        metadata: {
            pricing_id: estimatedCost.pricingId,
            provider_cost_cents: estimatedCost.providerCostCents,
            retail_multiplier: estimatedCost.retailMultiplier,
            estimated_input_tokens: estimatedUsage.inputTokens,
            estimated_output_tokens: estimatedUsage.outputTokens,
        },
    };

    const { data, error } = await admin
        .rpc("authorize_proxy_usage", { payload })
        .single<Record<string, unknown>>();

    if (error) {
        console.error("Nap proxy usage reservation failed", redactSupabaseError(error));
        return {
            allowed: false,
            reason: reasonFromAccessResolverError(error),
            reservationId: null,
            accessGrantId: null,
            estimatedBillableCostCents: estimatedCost.billableCostCents,
        };
    }

    const allowed = data?.allowed === true;
    return {
        allowed,
        reason: allowed ? null : readReservationReason(data?.reason),
        reservationId: typeof data?.reservation_id === "string" ? data.reservation_id : null,
        accessGrantId: typeof data?.access_grant_id === "string" ? data.access_grant_id : null,
        estimatedBillableCostCents: readNumeric(data?.estimated_billable_cost_cents) || estimatedCost.billableCostCents,
    };
}

export async function releaseProxyUsageReservation(
    admin: SupabaseAdmin,
    reservationId: string | null,
    status: "released" | "finalized" | "expired" = "released"
) {
    if (!reservationId) return;
    await admin.rpc("release_proxy_usage_reservation", {
        target_reservation_id: reservationId,
        target_status: status,
    });
}

export async function extendProxyUsageReservation(
    admin: SupabaseAdmin,
    reservationId: string | null,
    additionalCents: number
) {
    if (!reservationId || additionalCents <= 0) return { allowed: true, reason: null as string | null };
    const { data, error } = await admin
        .rpc("extend_proxy_usage_reservation", {
            target_reservation_id: reservationId,
            additional_cents: additionalCents,
        })
        .single<Record<string, unknown>>();
    if (error) throw new Error(error.message || "usage_reservation_extend_failed");
    return {
        allowed: data?.allowed === true,
        reason: typeof data?.reason === "string" ? data.reason : null,
    };
}

export function additionalReservationForReportedCost(
    providerCostCents: number | null,
    estimatedBillableCostCents: number,
    multiplier = configuredRetailMultiplier()
) {
    if (providerCostCents === null || providerCostCents <= 0) return 0;
    const finalBillable = providerCostCents * multiplier;
    return Math.max(Math.round((finalBillable - estimatedBillableCostCents) * 1_000_000) / 1_000_000, 0);
}

export async function recordProxyUsage(admin: SupabaseAdmin, usage: ProxyUsageInput) {
    const payload = await buildProxyUsagePayload(admin, usage);

    const { data, error } = await admin
        .rpc("record_proxy_usage_atomic", { payload })
        .single();

    if (error) {
        throw new Error(error.message || "usage_record_failed");
    }

    return data;
}

export async function finalizeProxyUsageReservation(
    admin: SupabaseAdmin,
    reservationId: string | null,
    usage: ProxyUsageInput
) {
    if (!reservationId) {
        return recordProxyUsage(admin, usage);
    }

    const payload = await buildProxyUsagePayload(admin, usage);
    const { data, error } = await admin
        .rpc("finalize_proxy_usage_reservation", {
            target_reservation_id: reservationId,
            payload,
        })
        .single();

    if (error) {
        throw new Error(error.message || "usage_finalize_failed");
    }

    return data;
}

export async function finalizeProxyUsageOverrun(
    admin: SupabaseAdmin,
    reservationId: string,
    usage: ProxyUsageInput
) {
    const payload = await buildProxyUsagePayload(admin, usage);
    const { data, error } = await admin
        .rpc("finalize_proxy_usage_overrun", { target_reservation_id: reservationId, payload })
        .single();
    if (error) throw new Error(error.message || "usage_overrun_finalize_failed");
    return data;
}

async function buildProxyUsagePayload(admin: SupabaseAdmin, usage: ProxyUsageInput) {
    const pricing = await lookupModelPricing(admin, usage.upstreamModel, usage.usage);
    if (!pricing) {
        throw new Error("pricing_not_configured");
    }

    const cost = calculateUsageCost(usage.usage, pricing);
    const providerCostCents = usage.providerCostCents ?? cost.providerCostCents;
    const billableCostCents = Math.round(providerCostCents * cost.retailMultiplier * 1_000_000) / 1_000_000;
    return {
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
        provider_cost_cents: providerCostCents,
        billable_cost_cents: billableCostCents,
        pricing_id: cost.pricingId,
        retail_multiplier: cost.retailMultiplier,
        request_id: usage.requestId,
        idempotency_key: usage.requestId ? `${usage.cliSessionId}:${usage.requestId}` : null,
        duration_ms: usage.durationMs,
        status: usage.status === "success" ? "completed" : "failed",
        metadata: {
            currency: cost.currency,
            upstream_request_id: usage.requestId,
            openrouter_generation_id: usage.generationId || null,
            ...usage.metadata,
        },
    };
}

export { usageFromOpenAiResponse };

function estimateReservationUsage(body: Record<string, unknown>, maxOutputTokens: number): OpenAiUsageBreakdown {
    const serializedInput = JSON.stringify(body.input ?? body.messages ?? body);
    const inputTokens = Math.ceil(serializedInput.length / 4);
    const configuredTranche = Number(process.env.NAP_INITIAL_OUTPUT_RESERVATION_TOKENS || "4096");
    const tranche = Number.isFinite(configuredTranche) && configuredTranche > 0 ? Math.floor(configuredTranche) : 4096;
    const outputTokens = Math.max(Math.min(Math.floor(maxOutputTokens), tranche), 1);

    return {
        inputTokens,
        cachedInputTokens: 0,
        uncachedInputTokens: inputTokens,
        outputTokens,
        reasoningOutputTokens: 0,
        totalTokens: inputTokens + outputTokens,
    };
}

function configuredRetailMultiplier() {
    const configured = Number(process.env.NAP_USAGE_RETAIL_MULTIPLIER || "1.25");
    return Number.isFinite(configured) && configured >= 1 ? configured : 1.25;
}

function readReservationReason(value: unknown): ProxyUsageReservation["reason"] {
    return typeof value === "string" && value ? value as ProxyUsageReservation["reason"] : "reservation_denied";
}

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
        text.includes("resolve_proxy_entitlement") ||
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
