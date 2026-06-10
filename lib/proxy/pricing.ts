import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type SupabaseAdmin = ReturnType<typeof createSupabaseAdminClient>;

export const DEFAULT_NAP_RETAIL_MULTIPLIER = 1.25;

export type OpenAiUsageBreakdown = {
    inputTokens: number;
    cachedInputTokens: number;
    uncachedInputTokens: number;
    outputTokens: number;
    reasoningOutputTokens: number;
    totalTokens: number;
};

export type PricingRow = {
    id: string;
    upstream_model: string;
    service_tier: string;
    context_tier: string;
    currency: string;
    input_cost_per_million_cents: number | string;
    cached_input_cost_per_million_cents: number | string;
    output_cost_per_million_cents: number | string;
    reasoning_output_cost_per_million_cents: number | string | null;
    retail_multiplier: number | string;
};

export type UsageCost = {
    pricingId: string;
    currency: string;
    retailMultiplier: number;
    providerCostCents: number;
    billableCostCents: number;
};

export async function lookupModelPricing(
    admin: SupabaseAdmin,
    upstreamModel: string,
    usage: OpenAiUsageBreakdown,
    serviceTier = "standard"
): Promise<PricingRow | null> {
    const preferredContextTier = contextTierForUsage(usage);
    const { data, error } = await admin
        .from("model_pricing")
        .select("id, upstream_model, service_tier, context_tier, currency, input_cost_per_million_cents, cached_input_cost_per_million_cents, output_cost_per_million_cents, reasoning_output_cost_per_million_cents, retail_multiplier")
        .eq("upstream_model", upstreamModel)
        .eq("service_tier", serviceTier)
        .eq("active", true)
        .in("context_tier", [preferredContextTier, "short"])
        .order("effective_from", { ascending: false })
        .limit(4);

    if (error) {
        throw new Error(`pricing_lookup_failed:${error.message}`);
    }

    const rows = (data || []) as PricingRow[];
    return rows.find((row) => row.context_tier === preferredContextTier)
        || rows.find((row) => row.context_tier === "short")
        || null;
}

export function calculateUsageCost(usage: OpenAiUsageBreakdown, pricing: PricingRow): UsageCost {
    const retailMultiplier = readRetailMultiplier(pricing.retail_multiplier);
    const outputRate = readNumeric(pricing.output_cost_per_million_cents);
    const reasoningRate = pricing.reasoning_output_cost_per_million_cents === null
        ? outputRate
        : readNumeric(pricing.reasoning_output_cost_per_million_cents);
    const visibleOutputTokens = Math.max(usage.outputTokens - usage.reasoningOutputTokens, 0);
    const providerCostCents = roundCostCents(
        costForTokens(usage.uncachedInputTokens, pricing.input_cost_per_million_cents)
        + costForTokens(usage.cachedInputTokens, pricing.cached_input_cost_per_million_cents)
        + costForTokens(visibleOutputTokens, outputRate)
        + costForTokens(usage.reasoningOutputTokens, reasoningRate)
    );
    const configuredMultiplier = getConfiguredRetailMultiplier(retailMultiplier);

    return {
        pricingId: pricing.id,
        currency: pricing.currency,
        retailMultiplier: configuredMultiplier,
        providerCostCents,
        billableCostCents: roundCostCents(providerCostCents * configuredMultiplier),
    };
}

export function usageFromOpenAiResponse(value: unknown): OpenAiUsageBreakdown {
    if (!value || typeof value !== "object") {
        return emptyUsage();
    }

    const response = value as { usage?: Record<string, unknown> };
    const usage = response.usage || {};
    const inputTokens = readNumber(usage.input_tokens) ?? readNumber(usage.prompt_tokens) ?? 0;
    const outputTokens = readNumber(usage.output_tokens) ?? readNumber(usage.completion_tokens) ?? 0;
    const inputDetails = readRecord(usage.input_tokens_details) || readRecord(usage.prompt_tokens_details);
    const outputDetails = readRecord(usage.output_tokens_details) || readRecord(usage.completion_tokens_details);
    const cachedInputTokens = readNumber(inputDetails?.cached_tokens) ?? readNumber(inputDetails?.cached_input_tokens) ?? 0;
    const reasoningOutputTokens = readNumber(outputDetails?.reasoning_tokens) ?? readNumber(outputDetails?.reasoning_output_tokens) ?? 0;
    const totalTokens = readNumber(usage.total_tokens) ?? inputTokens + outputTokens;

    return {
        inputTokens,
        cachedInputTokens,
        uncachedInputTokens: Math.max(inputTokens - cachedInputTokens, 0),
        outputTokens,
        reasoningOutputTokens,
        totalTokens,
    };
}

export function emptyUsage(): OpenAiUsageBreakdown {
    return {
        inputTokens: 0,
        cachedInputTokens: 0,
        uncachedInputTokens: 0,
        outputTokens: 0,
        reasoningOutputTokens: 0,
        totalTokens: 0,
    };
}

function contextTierForUsage(usage: OpenAiUsageBreakdown) {
    return usage.inputTokens > 272000 ? "long" : "short";
}

function getConfiguredRetailMultiplier(fallback: number) {
    const configured = Number(process.env.NAP_USAGE_RETAIL_MULTIPLIER || "");
    if (Number.isFinite(configured) && configured >= 1) {
        return configured;
    }
    return fallback || DEFAULT_NAP_RETAIL_MULTIPLIER;
}

function costForTokens(tokens: number, centsPerMillion: number | string) {
    return (Math.max(tokens, 0) / 1_000_000) * readNumeric(centsPerMillion);
}

function readNumeric(value: number | string) {
    const parsed = typeof value === "number" ? value : Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
}

function readRetailMultiplier(value: number | string) {
    const parsed = readNumeric(value);
    return parsed >= 1 ? parsed : DEFAULT_NAP_RETAIL_MULTIPLIER;
}

function roundCostCents(value: number) {
    return Math.round(value * 1_000_000) / 1_000_000;
}

function readNumber(value: unknown) {
    return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readRecord(value: unknown) {
    return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}
