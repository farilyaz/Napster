import { ProxyAuthError } from "@/lib/proxy/auth";
import { usageFromOpenAiResponse, type OpenAiUsageBreakdown } from "@/lib/proxy/pricing";
import type { NapProvider } from "@/lib/proxy/models";
import type { NextRequest } from "next/server";

export const STREAM_CONTENT_TYPES = ["text/event-stream", "application/x-ndjson"];

export type ProviderRequestConfig = {
    provider: NapProvider;
    url: string;
    headers: Headers;
};

export function providerRequestConfig(provider: NapProvider, request: NextRequest): ProviderRequestConfig {
    return { provider, url: openRouterResponsesUrl(), headers: openRouterHeaders(request) };
}

// OpenRouter does not expose OpenAI's native /responses/compact endpoint. Legacy
// callers are adapted by the Nap route through the regular Responses endpoint.
export function providerCompactRequestConfig(provider: NapProvider, request: NextRequest): ProviderRequestConfig {
    return providerRequestConfig(provider, request);
}

export function providerRequestId(headers: Headers) {
    return headers.get("x-request-id") || headers.get("x-openrouter-request-id") || headers.get("x-oai-request-id");
}

export function isProviderStream(contentType: string) {
    return STREAM_CONTENT_TYPES.some((type) => contentType.includes(type));
}

export function providerUsageFromResponse(_provider: NapProvider, value: unknown): OpenAiUsageBreakdown {
    return usageFromOpenAiResponse(value);
}

export function providerMeteringFromResponse(provider: NapProvider, value: unknown) {
    const record = value && typeof value === "object" ? value as Record<string, unknown> : {};
    const usage = record.usage && typeof record.usage === "object" ? record.usage as Record<string, unknown> : {};
    const costDollars = typeof usage.cost === "number" && Number.isFinite(usage.cost) ? usage.cost : null;
    return {
        usage: providerUsageFromResponse(provider, value),
        providerCostCents: costDollars === null ? null : Math.round(costDollars * 100_000_000) / 1_000_000,
        generationId: typeof record.id === "string" ? record.id : null,
    };
}

export function providerConfigStatus() {
    return {
        openrouter: {
            configured: Boolean(process.env.OPENROUTER_API_KEY?.trim()),
            responsesUrl: openRouterResponsesUrl(),
            modelsUrl: `${openRouterBaseUrl()}/models`,
        },
    };
}

function openRouterBaseUrl() {
    return (process.env.OPENROUTER_BASE_URL?.trim() || "https://openrouter.ai/api/v1").replace(/\/$/, "");
}

function openRouterResponsesUrl() {
    return `${openRouterBaseUrl()}/responses`;
}

function openRouterHeaders(request: NextRequest) {
    const key = process.env.OPENROUTER_API_KEY?.trim();
    if (!key) {
        throw new ProxyAuthError(500, "openrouter_key_missing", "OpenRouter proxy is not configured.");
    }

    const headers = new Headers({
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.OPENROUTER_SITE_URL?.trim() || "https://nap-code.com",
        "X-OpenRouter-Title": process.env.OPENROUTER_APP_NAME?.trim() || "Nap Code",
    });
    for (const name of ["x-stainless-timeout", "x-stainless-retry-count", "idempotency-key"]) {
        const value = request.headers.get(name);
        if (value) headers.set(name, value);
    }
    return headers;
}
