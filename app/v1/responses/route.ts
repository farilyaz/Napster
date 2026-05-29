import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { authenticateProxyRequest, proxyAuthErrorResponse, ProxyAuthError } from "@/lib/proxy/auth";
import { prepareResponsesBody, ProxyRequestError } from "@/lib/proxy/responses";
import { assertModelPricingConfigured, hasProxyQuota, recordProxyUsage, usageFromOpenAiResponse } from "@/lib/proxy/usage";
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
        const prepared = prepareResponsesBody(body);
        publicModel = prepared.publicModel;
        upstreamModel = prepared.upstreamModel;
        reasoningEffort = prepared.reasoningEffort;

        const quota = await hasProxyQuota(admin, context.profileId, context.cliSessionId);
        if (!quota.allowed) {
            const reason = quota.reason || "quota_lookup_failed";
            throw new ProxyAuthError(statusForQuotaReason(reason), reason, messageForQuotaReason(reason));
        }

        const pricingConfigured = await assertModelPricingConfigured(admin, upstreamModel);
        if (!pricingConfigured) {
            throw new ProxyAuthError(402, "pricing_not_configured", "Nap usage pricing is not configured for this model.");
        }

        const upstream = await fetch(OPENAI_RESPONSES_URL, {
            method: "POST",
            headers: upstreamHeaders(request),
            body: JSON.stringify(prepared.body),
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
                    usage,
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
        recordProxyUsage(admin, {
            profileId: context.profileId,
            cliSessionId: context.cliSessionId,
            modelSlug: publicModel,
            upstreamModel,
            reasoningEffort,
            status: upstream.ok ? "success" : "error",
            durationMs: Date.now() - startedAt,
            requestId,
            usage,
        }).catch(() => undefined);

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
                usage: usageFromOpenAiResponse(null),
                status: "error",
                durationMs: Date.now() - startedAt,
                requestId: null,
                metadata: { proxy_error: error instanceof Error ? error.message : "unknown" },
            }).catch(() => undefined);
        }
        if (error instanceof ProxyRequestError) {
            return proxyAuthErrorResponse(new ProxyAuthError(400, error.code, error.message));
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
    let usage = usageFromOpenAiResponse(null);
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

function statusForQuotaReason(reason: string) {
    if (reason.endsWith("_lookup_failed") || reason === "quota_lookup_failed") {
        return 500;
    }
    return reason === "subscription_required" || reason === "quota_exhausted" || reason === "pricing_not_configured" ? 402 : 403;
}

function messageForQuotaReason(reason: string) {
    switch (reason) {
        case "session_lookup_failed":
            return "Could not verify your Nap CLI session.";
        case "organization_required":
            return "Select an active Nap organization before using hosted models.";
        case "membership_lookup_failed":
            return "Could not verify your Nap organization membership.";
        case "membership_required":
            return "Your Nap organization membership is not approved for hosted usage.";
        case "organization_lookup_failed":
            return "Could not verify your Nap organization balance.";
        case "subscription_lookup_failed":
            return "Could not verify your Nap organization subscription.";
        case "subscription_required":
            return "Your Nap organization needs an active subscription to use hosted models.";
        case "quota_exhausted":
            return "Your Nap organization usage balance is exhausted.";
        case "session_revoked":
            return "Nap CLI session was revoked.";
        default:
            return "Could not verify Nap organization usage access.";
    }
}
