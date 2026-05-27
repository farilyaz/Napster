import { isNapProxyModelSlug, resolveNapProxyModel, upstreamModelFor } from "@/lib/proxy/models";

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
    reasoningEffort: string | null;
    body: Record<string, unknown>;
};

export function prepareResponsesBody(input: Record<string, unknown>): PreparedResponsesBody {
    const publicModel = typeof input.model === "string" ? input.model : "";
    if (!isNapProxyModelSlug(publicModel)) {
        throw new ProxyRequestError("unsupported_model", "Requested model is not available on Nap.");
    }

    const upstreamModel = upstreamModelFor(publicModel) || publicModel;
    const modelConfig = resolveNapProxyModel(publicModel);
    return {
        publicModel,
        upstreamModel,
        reasoningEffort: readReasoningEffort(input.reasoning),
        body: {
            ...input,
            model: upstreamModel,
            metadata: {
                ...(isPlainRecord(input.metadata) ? input.metadata : {}),
                nap_public_model: publicModel,
                nap_model_profile: modelConfig?.displayName || publicModel,
            },
        },
    };
}

function readReasoningEffort(value: unknown) {
    return isPlainRecord(value) && typeof value.effort === "string" ? value.effort : null;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
