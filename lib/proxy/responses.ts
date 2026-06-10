import { canonicalModelSlug, isNapProxyModelSlug, resolveNapProxyModel, upstreamModelFor, upstreamReasoningFor } from "@/lib/proxy/models";
import type { NapProvider } from "@/lib/proxy/models";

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
    body: Record<string, unknown>;
};

export function prepareResponsesBody(input: Record<string, unknown>): PreparedResponsesBody {
    const requestedModel = typeof input.model === "string" ? input.model : "";
    if (!isNapProxyModelSlug(requestedModel)) {
        throw new ProxyRequestError("unsupported_model", "Requested model is not available on Nap.");
    }

    const publicModel = canonicalModelSlug(requestedModel) || requestedModel;
    const upstreamModel = upstreamModelFor(requestedModel) || publicModel;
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
        reasoning: {
            ...(isPlainRecord(input.reasoning) ? input.reasoning : {}),
            effort: upstreamReasoningEffort,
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
        provider: modelConfig?.provider || "openai",
        reasoningEffort: requestedReasoningEffort || modelConfig?.defaultReasoningLevel || null,
        body,
    };
}

function readReasoningEffort(value: unknown) {
    return isPlainRecord(value) && typeof value.effort === "string" ? value.effort : null;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
