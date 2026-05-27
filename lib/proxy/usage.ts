import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type SupabaseAdmin = ReturnType<typeof createSupabaseAdminClient>;

export type ProxyUsageInput = {
    profileId: string;
    cliSessionId: string;
    modelSlug: string;
    upstreamModel: string;
    reasoningEffort: string | null;
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
    status: "success" | "error";
    durationMs: number;
    requestId: string | null;
    metadata?: Record<string, unknown>;
};

type IndividualAccountRow = {
    remaining_tokens: number | null;
};

export async function hasProxyQuota(admin: SupabaseAdmin, profileId: string) {
    const { data, error } = await admin
        .from("individual_accounts")
        .select("remaining_tokens")
        .eq("profile_id", profileId)
        .maybeSingle<IndividualAccountRow>();

    if (error) {
        return { allowed: false, reason: "quota_lookup_failed" as const };
    }

    if (data && Number(data.remaining_tokens || 0) <= 0) {
        return { allowed: false, reason: "quota_exhausted" as const };
    }

    return { allowed: true, reason: null };
}

export async function recordProxyUsage(admin: SupabaseAdmin, usage: ProxyUsageInput) {
    const now = new Date().toISOString();
    const billableTokens = usage.totalTokens || usage.inputTokens + usage.outputTokens;

    await admin.from("usage_events").insert({
        profile_id: usage.profileId,
        cli_session_id: usage.cliSessionId,
        model: usage.modelSlug,
        provider: "nap-hosted-proxy",
        reasoning_effort: usage.reasoningEffort,
        input_tokens: usage.inputTokens,
        output_tokens: usage.outputTokens,
        billable_tokens: billableTokens,
        status: usage.status,
        duration_ms: usage.durationMs,
        created_at: now,
        metadata: {
            upstream_model: usage.upstreamModel,
            request_id: usage.requestId,
            ...usage.metadata,
        },
    });
}

export function usageFromOpenAiResponse(value: unknown) {
    if (!value || typeof value !== "object") {
        return { inputTokens: 0, outputTokens: 0, totalTokens: 0 };
    }

    const response = value as { usage?: Record<string, unknown> };
    const usage = response.usage || {};
    const inputTokens = readNumber(usage.input_tokens) ?? readNumber(usage.prompt_tokens) ?? 0;
    const outputTokens = readNumber(usage.output_tokens) ?? readNumber(usage.completion_tokens) ?? 0;
    const totalTokens = readNumber(usage.total_tokens) ?? inputTokens + outputTokens;
    return { inputTokens, outputTokens, totalTokens };
}

function readNumber(value: unknown) {
    return typeof value === "number" && Number.isFinite(value) ? value : null;
}
