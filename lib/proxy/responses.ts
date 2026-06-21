import { canonicalModelSlug, isNapProxyModelSlug, modelIdentityInstructions, resolveNapProxyModel, upstreamModelFor, upstreamReasoningFor } from "@/lib/proxy/models";
import type { NapProvider } from "@/lib/proxy/models";
import { getFallbackOpenRouterModels, type OpenRouterModelMetadata } from "@/lib/proxy/openrouter-models";

export class ProxyRequestError extends Error {
    code: string;

    constructor(code: string, message: string) {
        super(message);
        this.code = code;
    }
}

export type PreparedResponsesBody = {
    publicModel: string;
    upstreamModel: string;
    provider: NapProvider;
    reasoningEffort: string | null;
    maxOutputTokens: number;
    body: Record<string, unknown>;
};

export function prepareResponsesBody(
    input: Record<string, unknown>,
    registry: Map<string, OpenRouterModelMetadata> = getFallbackOpenRouterModels()
): PreparedResponsesBody {
    const requestedModel = typeof input.model === "string" ? input.model : "";
    if (!isNapProxyModelSlug(requestedModel)) {
        throw new ProxyRequestError("unsupported_model", "Requested model is not available on Nap.");
    }

    const publicModel = canonicalModelSlug(requestedModel) || requestedModel;
    const upstreamModel = upstreamModelFor(requestedModel) || publicModel;
    const upstreamMetadata = registry.get(upstreamModel);
    const modelConfig = resolveNapProxyModel(requestedModel);
    const requestedReasoningEffort = readReasoningEffort(input.reasoning);
    const upstreamReasoningEffort = modelConfig
        ? upstreamReasoningFor(modelConfig, requestedReasoningEffort)
        : requestedReasoningEffort;
    if (!upstreamReasoningEffort) {
        throw new ProxyRequestError("unsupported_reasoning", "Requested reasoning level is not available on this model.");
    }

    const body = {
        ...input,
        model: upstreamModel,
        instructions: hostedInstructions(modelConfig, input.instructions),
        max_output_tokens: clampMaxOutputTokens(
            input.max_output_tokens,
            upstreamMetadata?.maxCompletionTokens || modelConfig?.maxOutputTokens
        ),
        reasoning: {
            ...(isPlainRecord(input.reasoning) ? input.reasoning : {}),
            effort: upstreamReasoningEffort,
        },
        provider: {
            require_parameters: true,
            allow_fallbacks: true,
        },
        metadata: {
            ...(isPlainRecord(input.metadata) ? input.metadata : {}),
            nap_public_model: publicModel,
            nap_requested_model: requestedModel,
            nap_model_profile: modelConfig?.displayName || publicModel,
        },
    };

    return {
        publicModel,
        upstreamModel,
        provider: modelConfig?.provider || "openrouter",
        reasoningEffort: requestedReasoningEffort || modelConfig?.defaultReasoningLevel || null,
        maxOutputTokens: upstreamMetadata?.maxCompletionTokens || modelConfig?.maxOutputTokens || 4096,
        body,
    };
}

function hostedInstructions(modelConfig: ReturnType<typeof resolveNapProxyModel>, requested: unknown) {
    const identity = modelConfig ? modelIdentityInstructions(modelConfig) : "";
    const userInstructions = typeof requested === "string" ? requested.trim() : "";
    return [identity, userInstructions].filter(Boolean).join("\n\n");
}

function clampMaxOutputTokens(value: unknown, modelLimit: number | undefined) {
    const limit = modelLimit || 4096;
    const requested = typeof value === "number" && Number.isFinite(value) ? Math.floor(value) : limit;
    return Math.max(1, Math.min(requested, limit));
}

function readReasoningEffort(value: unknown) {
    return isPlainRecord(value) && typeof value.effort === "string" ? value.effort : null;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
