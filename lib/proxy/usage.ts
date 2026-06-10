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
    remainingCents?: number | string | null;
    diagnostics?: Record<string, unknown> | null;
};

type TokenBalanceRow = {
    included_tokens: number | string | null;
    purchased_tokens: number | string | null;
    used_tokens: number | string | null;
    remaining_tokens: number | string | null;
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

    const tokenBalance = await readProxyTokenBalance(admin, data.accountKind || null, profileId, data.organizationId || null);
    if (!tokenBalance.ok) {
        return {
            allowed: false,
            reason: "quota_lookup_failed" as ProxyQuotaReason,
            diagnostics: {
                ...(data.diagnostics || {}),
                token_balance_ok: false,
            },
        };
    }

    if (tokenBalance.hasTokenLimit && tokenBalance.remainingTokens <= 0) {
        return {
            allowed: false,
            reason: "quota_exhausted" as ProxyQuotaReason,
            diagnostics: {
                ...(data.diagnostics || {}),
                token_balance_ok: false,
                token_limit_tokens: tokenBalance.totalTokens,
                token_remaining_tokens: tokenBalance.remainingTokens,
            },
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
        tokenLimitTokens: tokenBalance.totalTokens,
        tokenUsedTokens: tokenBalance.usedTokens,
        tokenRemainingTokens: tokenBalance.remainingTokens,
        diagnostics: {
            ...(data.diagnostics || {}),
            token_balance_ok: true,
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

function estimateReservationUsage(body: Record<string, unknown>, maxOutputTokens: number): OpenAiUsageBreakdown {
    const serializedInput = JSON.stringify(body.input ?? body.messages ?? body);
    const inputTokens = Math.ceil(serializedInput.length / 4);
    const outputTokens = Math.max(Math.floor(maxOutputTokens), 1);

    return {
        inputTokens,
        cachedInputTokens: 0,
        uncachedInputTokens: inputTokens,
        outputTokens,
        reasoningOutputTokens: 0,
        totalTokens: inputTokens + outputTokens,
    };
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

async function readProxyTokenBalance(
    admin: SupabaseAdmin,
    accountKind: "individual" | "organization" | null,
    profileId: string,
    organizationId: string | null
) {
    const empty = {
        ok: true,
        hasTokenLimit: false,
        totalTokens: 0,
        usedTokens: 0,
        remainingTokens: 0,
    };

    if (accountKind === "organization") {
        if (!organizationId) return empty;
        const { data, error } = await admin
            .from("organizations")
            .select("included_tokens, purchased_tokens, used_tokens, remaining_tokens")
            .eq("id", organizationId)
            .maybeSingle<TokenBalanceRow>();
        if (error) return { ...empty, ok: false };
        return normalizeTokenBalance(data);
    }

    if (accountKind === "individual") {
        const { data, error } = await admin
            .from("individual_accounts")
            .select("included_tokens, purchased_tokens, used_tokens, remaining_tokens")
            .eq("profile_id", profileId)
            .maybeSingle<TokenBalanceRow>();
        if (error) return { ...empty, ok: false };
        return normalizeTokenBalance(data);
    }

    return empty;
}

function normalizeTokenBalance(row: TokenBalanceRow | null) {
    const includedTokens = readNumeric(row?.included_tokens);
    const purchasedTokens = readNumeric(row?.purchased_tokens);
    const usedTokens = readNumeric(row?.used_tokens);
    const totalTokens = includedTokens + purchasedTokens;
    const remainingTokens = row ? readNumeric(row.remaining_tokens) : 0;

    return {
        ok: true,
        hasTokenLimit: totalTokens > 0,
        totalTokens,
        usedTokens,
        remainingTokens,
    };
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
