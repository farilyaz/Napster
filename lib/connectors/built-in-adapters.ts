import rawTools from "@/data/connector-tools.json";
import { providerRequestHeaders, validateProviderPayload } from "@/lib/connectors/provider-adapters";
import {
    ConnectorSdkError,
    providerHttpError,
    registerConnectorAdapter,
    withConnectorRetry,
    type ConnectorToolContext,
} from "@/lib/connectors/sdk";

type ToolSpec = (typeof rawTools.tools)[number];
let registered = false;

export function registerBuiltInConnectorAdapters() {
    if (registered) return;
    registered = true;
    for (const spec of rawTools.tools) {
        registerConnectorAdapter({
            key: spec.adapterKey,
            execute: (input, context) => executeProviderRequest(spec, input, context),
        });
    }
}

async function executeProviderRequest(
    spec: ToolSpec,
    input: Record<string, unknown>,
    context: ConnectorToolContext
) {
    const { url, remaining } = requestUrl(spec, input);
    const request = requestBody(spec, remaining);
    return withConnectorRetry(async () => {
        const headers = new Headers({
            Accept: "application/json",
            Authorization: `Bearer ${context.accessToken}`,
            "User-Agent": "Nap-Connectors/1.0",
        });
        if (request.contentType) headers.set("Content-Type", request.contentType);
        for (const [name, value] of Object.entries(providerRequestHeaders(spec.provider, context))) {
            headers.set(name, value);
        }
        for (const [name, value] of Object.entries(spec.request.headers)) {
            if (typeof value === "string") headers.set(name, value);
        }
        const response = await fetch(url, {
            method: spec.request.method,
            headers,
            body: request.body,
            signal: AbortSignal.timeout(20_000),
        });
        if (!response.ok) throw providerHttpError(response.status, response.headers.get("retry-after"));
        const payload = await response.json() as Record<string, unknown>;
        return validateProviderPayload(spec.provider, payload);
    });
}

function requestUrl(spec: ToolSpec, input: Record<string, unknown>) {
    let value = spec.request.url;
    const remaining = { ...input };
    for (const name of spec.request.pathParams) {
        const part = remaining[name];
        if (typeof part !== "string" || !part) throw new ConnectorSdkError("invalid_tool_input", `Missing ${name}.`, false);
        value = value.replace(`{${name}}`, encodeURIComponent(part));
        delete remaining[name];
    }
    const url = new URL(value);
    for (const name of spec.request.queryParams) {
        const part = remaining[name];
        if (typeof part === "string" || typeof part === "number" || typeof part === "boolean") {
            url.searchParams.set(name, String(part));
        }
        delete remaining[name];
    }
    return { url, remaining };
}

function requestBody(spec: ToolSpec, input: Record<string, unknown>) {
    if (spec.request.method === "GET") return { body: undefined, contentType: undefined };
    if (spec.request.body === "form") {
        const form = new URLSearchParams();
        for (const [key, value] of Object.entries(input)) {
            if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
                form.set(key, String(value));
            }
        }
        return { body: form, contentType: "application/x-www-form-urlencoded" };
    }
    if (spec.request.body === "graphql") {
        return {
            body: JSON.stringify({ query: spec.request.graphql, variables: input }),
            contentType: "application/json",
        };
    }
    if (spec.request.body === "google_folder") {
        return {
            body: JSON.stringify({ name: input.name, mimeType: "application/vnd.google-apps.folder" }),
            contentType: "application/json",
        };
    }
    if (spec.request.body === "notion_page") {
        return {
            body: JSON.stringify({
                parent: { page_id: input.parent },
                properties: { title: { title: [{ text: { content: input.title } }] } },
            }),
            contentType: "application/json",
        };
    }
    return { body: JSON.stringify(input), contentType: "application/json" };
}
