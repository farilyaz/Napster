import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { authenticateProxyRequest, proxyAuthErrorResponse, ProxyAuthError } from "@/lib/proxy/auth";
import { isNapProxyModelSlug, resolveNapProxyModel, upstreamModelFor } from "@/lib/proxy/models";
import { hasProxyQuota, recordProxyUsage, usageFromOpenAiResponse } from "@/lib/proxy/usage";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const OPENAI_RESPONSES_URL = "https://api.openai.com/v1/responses";
const STREAM_CONTENT_TYPES = ["text/event-stream", "application/x-ndjson"];

export async function POST(request: NextRequest) {
    const startedAt = Date.now();
    const admin = createSupabaseAdminClient();
    let context: Awaited<ReturnType<typeof authenticateProxyRequest>> | null = null;
    let publicModel = "";
    let upstreamModel = "";
    let reasoningEffort: string | null = null;

    try {
        context = await authenticateProxyRequest(request, admin);
        const body = await request.json() as Record<string, unknown>;
        publicModel = typeof body.model === "string" ? body.model : "";
        if (!isNapProxyModelSlug(publicModel)) {
            throw new ProxyAuthError(400, "unsupported_model", "Requested model is not available on Nap.");
        }

        const quota = await hasProxyQuota(admin, context.profileId);
        if (!quota.allowed) {
            const reason = quota.reason || "quota_lookup_failed";
            throw new ProxyAuthError(402, reason, reason === "quota_exhausted" ? "Nap usage quota is exhausted." : "Could not verify Nap usage quota.");
        }

        upstreamModel = upstreamModelFor(publicModel) || publicModel;
        const modelConfig = resolveNapProxyModel(publicModel);
        body.model = upstreamModel;
        body.metadata = {
            ...(isPlainRecord(body.metadata) ? body.metadata : {}),
            nap_public_model: publicModel,
            nap_model_profile: modelConfig?.displayName || publicModel,
        };
        reasoningEffort = readReasoningEffort(body.reasoning);

        const upstream = await fetch(OPENAI_RESPONSES_URL, {
            method: "POST",
            headers: upstreamHeaders(request),
            body: JSON.stringify(body),
        });

        const requestId = upstream.headers.get("x-request-id") || upstream.headers.get("x-oai-request-id");
        const contentType = upstream.headers.get("content-type") || "";
        if (upstream.body && STREAM_CONTENT_TYPES.some((type) => contentType.includes(type))) {
            const { stream, usagePromise } = meterStreamingBody(upstream.body);
            usagePromise.then((usage) => {
                if (!context) return;
                recordProxyUsage(admin, {
                    profileId: context.profileId,
                    cliSessionId: context.cliSessionId,
                    modelSlug: publicModel,
                    upstreamModel,
                    reasoningEffort,
                    status: upstream.ok ? "success" : "error",
                    durationMs: Date.now() - startedAt,
                    requestId,
                    ...usage,
                }).catch(() => undefined);
            });

            return new Response(stream, {
                status: upstream.status,
                statusText: upstream.statusText,
                headers: responseHeaders(upstream.headers),
            });
        }

        const text = await upstream.text();
        const json = tryParseJson(text);
        const usage = usageFromOpenAiResponse(json);
        await recordProxyUsage(admin, {
            profileId: context.profileId,
            cliSessionId: context.cliSessionId,
            modelSlug: publicModel,
            upstreamModel,
            reasoningEffort,
            status: upstream.ok ? "success" : "error",
            durationMs: Date.now() - startedAt,
            requestId,
            ...usage,
        });

        return new Response(text, {
            status: upstream.status,
            statusText: upstream.statusText,
            headers: responseHeaders(upstream.headers),
        });
    } catch (error) {
        if (context && publicModel && upstreamModel) {
            await recordProxyUsage(admin, {
                profileId: context.profileId,
                cliSessionId: context.cliSessionId,
                modelSlug: publicModel,
                upstreamModel,
                reasoningEffort,
                inputTokens: 0,
                outputTokens: 0,
                totalTokens: 0,
                status: "error",
                durationMs: Date.now() - startedAt,
                requestId: null,
                metadata: { proxy_error: error instanceof Error ? error.message : "unknown" },
            }).catch(() => undefined);
        }
        return proxyAuthErrorResponse(error);
    }
}

function upstreamHeaders(request: NextRequest) {
    const apiKey = process.env.OPENAI_API_KEY?.trim();
    if (!apiKey) {
        throw new ProxyAuthError(500, "server_error", "Nap proxy is not configured.");
    }

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${apiKey}`);
    headers.set("Content-Type", "application/json");
    for (const name of ["openai-beta", "x-stainless-timeout", "x-stainless-retry-count"]) {
        const value = request.headers.get(name);
        if (value) headers.set(name, value);
    }
    return headers;
}

function responseHeaders(upstreamHeaders: Headers) {
    const headers = new Headers();
    for (const [name, value] of upstreamHeaders.entries()) {
        if (["connection", "content-encoding", "content-length", "transfer-encoding"].includes(name.toLowerCase())) {
            continue;
        }
        headers.set(name, value);
    }
    headers.set("Cache-Control", "no-store");
    headers.set("X-Nap-Proxy", "responses");
    return headers;
}

function meterStreamingBody(body: ReadableStream<Uint8Array>) {
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();
    let buffered = "";
    let usage = { inputTokens: 0, outputTokens: 0, totalTokens: 0 };
    let resolveUsage: (value: typeof usage) => void;
    const usagePromise = new Promise<typeof usage>((resolve) => {
        resolveUsage = resolve;
    });

    const stream = body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
        transform(chunk, controller) {
            const text = decoder.decode(chunk, { stream: true });
            buffered += text;
            usage = usageFromStreamBuffer(buffered, usage);
            controller.enqueue(encoder.encode(text));
        },
        flush(controller) {
            const text = decoder.decode();
            if (text) {
                buffered += text;
                usage = usageFromStreamBuffer(buffered, usage);
                controller.enqueue(encoder.encode(text));
            }
            resolveUsage(usage);
        },
    }));

    return { stream, usagePromise };
}

function usageFromStreamBuffer(buffer: string, fallback: ReturnType<typeof usageFromOpenAiResponse>) {
    let current = fallback;
    for (const line of buffer.split("\n")) {
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (!data || data === "[DONE]") continue;
        const parsed = tryParseJson(data);
        if (!isPlainRecord(parsed)) continue;
        if (parsed.type === "response.completed" && isPlainRecord(parsed.response)) {
            current = usageFromOpenAiResponse(parsed.response);
        } else if (isPlainRecord(parsed.usage)) {
            current = usageFromOpenAiResponse(parsed);
        }
    }
    return current;
}

function readReasoningEffort(value: unknown) {
    return isPlainRecord(value) && typeof value.effort === "string" ? value.effort : null;
}

function tryParseJson(value: string): unknown {
    try {
        return JSON.parse(value);
    } catch {
        return null;
    }
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
