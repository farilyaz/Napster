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
    return {
        provider,
        url: providerResponsesUrl(provider),
        headers: providerHeaders(provider, request),
    };
}

export function providerCompactRequestConfig(provider: NapProvider, request: NextRequest): ProviderRequestConfig {
    return {
        provider,
        url: providerCompactUrl(provider),
        headers: providerHeaders(provider, request),
    };
}

export function providerRequestId(headers: Headers) {
    return headers.get("x-request-id")
        || headers.get("x-oai-request-id")
        || headers.get("x-minimax-request-id");
}

export function isProviderStream(contentType: string) {
    return STREAM_CONTENT_TYPES.some((type) => contentType.includes(type));
}

export function providerUsageFromResponse(provider: NapProvider, value: unknown): OpenAiUsageBreakdown {
    if (provider === "minimax") {
        const minimaxUsage = usageFromMiniMaxResponse(value);
        if (minimaxUsage) return minimaxUsage;
    }
    return usageFromOpenAiResponse(value);
}

function usageFromMiniMaxResponse(value: unknown): OpenAiUsageBreakdown | null {
    if (!value || typeof value !== "object") return null;
    const response = value as { usage?: Record<string, unknown> };
    const usage = response.usage;
    if (!usage || typeof usage !== "object") return null;

    const directCacheRead = readNumber(usage.cache_read_input_tokens);
    const cacheCreation = readNumber(usage.cache_creation_input_tokens) ?? 0;
    if (directCacheRead === null && cacheCreation === 0) {
        return null;
    }

    const newInputTokens = readNumber(usage.input_tokens) ?? readNumber(usage.prompt_tokens) ?? 0;
    const cachedInputTokens = directCacheRead ?? 0;
    const outputTokens = readNumber(usage.output_tokens) ?? readNumber(usage.completion_tokens) ?? 0;
    const outputDetails = readRecord(usage.output_tokens_details) || readRecord(usage.completion_tokens_details);
    const reasoningOutputTokens = readNumber(outputDetails?.reasoning_tokens)
        ?? readNumber(outputDetails?.reasoning_output_tokens)
        ?? readNumber(usage.reasoning_tokens)
        ?? readNumber(usage.reasoning_output_tokens)
        ?? 0;
    const uncachedInputTokens = newInputTokens + cacheCreation;
    const inputTokens = uncachedInputTokens + cachedInputTokens;
    const totalTokens = readNumber(usage.total_tokens) ?? inputTokens + outputTokens;

    return {
        inputTokens,
        cachedInputTokens,
        uncachedInputTokens,
        outputTokens,
        reasoningOutputTokens,
        totalTokens,
    };
}

export function providerConfigStatus() {
    return {
        openai: {
            configured: Boolean(process.env.OPENAI_API_KEY?.trim()),
            responsesUrl: providerResponsesUrl("openai"),
            compactUrl: providerCompactUrl("openai"),
        },
        minimax: {
            configured: Boolean(process.env.MINIMAX_API_KEY?.trim()),
            responsesUrl: providerResponsesUrl("minimax"),
            compactUrl: providerCompactUrl("minimax"),
        },
    };
}

function providerResponsesUrl(provider: NapProvider) {
    if (provider === "minimax") {
        const base = process.env.MINIMAX_RESPONSES_URL?.trim()
            || process.env.MINIMAX_OPENAI_BASE_URL?.trim()
            || "https://api.minimax.io/v1";
        return base.endsWith("/responses") ? base : `${base.replace(/\/$/, "")}/responses`;
    }

    return process.env.OPENAI_RESPONSES_URL?.trim() || "https://api.openai.com/v1/responses";
}

function providerCompactUrl(provider: NapProvider) {
    if (provider === "minimax") {
        const base = process.env.MINIMAX_RESPONSES_COMPACT_URL?.trim()
            || process.env.MINIMAX_RESPONSES_URL?.trim()
            || process.env.MINIMAX_OPENAI_BASE_URL?.trim()
            || "https://api.minimax.io/v1";
        return base.endsWith("/responses/compact")
            ? base
            : `${base.replace(/\/responses$/, "").replace(/\/$/, "")}/responses/compact`;
    }

    return process.env.OPENAI_RESPONSES_COMPACT_URL?.trim() || "https://api.openai.com/v1/responses/compact";
}

function providerHeaders(provider: NapProvider, request: NextRequest) {
    const apiKey = providerApiKey(provider);
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${apiKey}`);
    headers.set("Content-Type", "application/json");

    for (const name of forwardedProviderHeaders(provider)) {
        const value = request.headers.get(name);
        if (value) headers.set(name, value);
    }

    return headers;
}

function providerApiKey(provider: NapProvider) {
    if (provider === "minimax") {
        const key = process.env.MINIMAX_API_KEY?.trim();
        if (!key) {
            throw new ProxyAuthError(500, "minimax_key_missing", "MiniMax proxy is not configured.");
        }
        return key;
    }

    const key = process.env.OPENAI_API_KEY?.trim();
    if (!key) {
        throw new ProxyAuthError(500, "openai_key_missing", "OpenAI proxy is not configured.");
    }
    return key;
}

function forwardedProviderHeaders(provider: NapProvider) {
    if (provider === "minimax") {
        return ["x-stainless-timeout", "x-stainless-retry-count"];
    }
    return ["openai-beta", "x-stainless-timeout", "x-stainless-retry-count"];
}

function readNumber(value: unknown) {
    return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readRecord(value: unknown) {
    return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}
