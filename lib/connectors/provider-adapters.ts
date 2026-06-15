import { ConnectorSdkError, type ConnectorToolContext } from "@/lib/connectors/sdk";

export function providerRequestHeaders(provider: string, context: ConnectorToolContext) {
    const headers: Record<string, string> = {};
    if (provider === "github") {
        headers.Accept = "application/vnd.github+json";
        headers["X-GitHub-Api-Version"] = "2022-11-28";
    }
    if (provider === "notion") headers["Notion-Version"] = "2025-09-03";
    if (provider === "vercel") headers["Idempotency-Key"] = context.idempotencyKey;
    return headers;
}

export function validateProviderPayload(provider: string, payload: Record<string, unknown>) {
    if (provider === "slack" && payload.ok === false) {
        const code = typeof payload.error === "string" ? payload.error : "provider_request_failed";
        throw new ConnectorSdkError(code === "invalid_auth" ? "provider_authorization_failed" : "provider_request_failed", "Slack rejected the connector request.", false);
    }
    if (provider === "linear" && Array.isArray(payload.errors) && payload.errors.length > 0) {
        throw new ConnectorSdkError("provider_request_failed", "Linear rejected the connector request.", false);
    }
    if (provider === "figma" && typeof payload.err === "string") {
        throw new ConnectorSdkError("provider_request_failed", "Figma rejected the connector request.", false);
    }
    return payload;
}
