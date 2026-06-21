import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { messageForProxyAccessReason, statusForProxyAccessReason } from "@/lib/proxy/access";
import { authenticateProxyRequest, proxyAuthErrorResponse, ProxyAuthError } from "@/lib/proxy/auth";
import { fetchProviderResponse, isProviderStream, providerMeteringFromResponse, providerRequestConfig, providerRequestId } from "@/lib/proxy/providers";
import { prepareResponsesBody, ProxyRequestError } from "@/lib/proxy/responses";
import { additionalReservationForReportedCost, assertModelPricingConfigured, authorizeProxyUsageReservation, extendProxyUsageReservation, finalizeProxyUsageOverrun, finalizeProxyUsageReservation, hasProxyQuota, recordProxyUsage, releaseProxyUsageReservation, usageFromOpenAiResponse } from "@/lib/proxy/usage";
import type { NapProvider } from "@/lib/proxy/models";
import { getOpenRouterModelRegistry } from "@/lib/proxy/openrouter-models";
import { NextRequest } from "next/server";
import crypto from "crypto";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
    const startedAt = Date.now();
    const admin = createSupabaseAdminClient();
    let context: Awaited<ReturnType<typeof authenticateProxyRequest>> | null = null;
    let publicModel = "";
    let upstreamModel = "";
    let provider: NapProvider = "openrouter";
    let reasoningEffort: string | null = null;
    let reservationId: string | null = null;
    let reservationEstimateCents = 0;
    let upstreamAttempted = false;

    try {
        context = await authenticateProxyRequest(request, admin);
        const body = await request.json() as Record<string, unknown>;
        const prepared = prepareResponsesBody(body, await getOpenRouterModelRegistry());
        publicModel = prepared.publicModel;
        upstreamModel = prepared.upstreamModel;
        provider = prepared.provider;
        reasoningEffort = prepared.reasoningEffort;

        const quota = await hasProxyQuota(admin, context.profileId, context.cliSessionId);
        if (!quota.allowed) {
            const reason = quota.reason || "quota_lookup_failed";
            throw new ProxyAuthError(statusForProxyAccessReason(reason), reason, messageForProxyAccessReason(reason));
        }

        const pricingConfigured = await assertModelPricingConfigured(admin, upstreamModel);
        if (!pricingConfigured) {
            throw new ProxyAuthError(402, "pricing_not_configured", "Nap usage pricing is not configured for this model.");
        }

        const reservation = await authorizeProxyUsageReservation(admin, {
            profileId: context.profileId,
            cliSessionId: context.cliSessionId,
            modelSlug: publicModel,
            upstreamModel,
            body: prepared.body,
            maxOutputTokens: prepared.maxOutputTokens,
            requestId: request.headers.get("idempotency-key") || crypto.randomUUID(),
        });
        if (!reservation.allowed) {
            const reason = reservation.reason === "reservation_denied"
                ? "quota_exhausted"
                : reservation.reason || "quota_exhausted";
            throw new ProxyAuthError(statusForProxyAccessReason(reason), reason, messageForProxyAccessReason(reason));
        }
        reservationId = reservation.reservationId;
        reservationEstimateCents = reservation.estimatedBillableCostCents;

        upstreamAttempted = true;
        const providerConfig = providerRequestConfig(provider, request);
        const upstream = await fetchProviderResponse(providerConfig, JSON.stringify(prepared.body));
        if (upstream.status === 402) {
            throw new ProxyAuthError(503, "openrouter_credits_exhausted", "Nap's model provider is temporarily unavailable.");
        }

        const requestId = providerRequestId(upstream.headers);
        const clientRequestId = request.headers.get("idempotency-key") || requestId;
        const requestIdentityMetadata = {
            upstream_request_id: requestId,
            root_request_id: request.headers.get("x-nap-root-request-id"),
            segment_index: request.headers.get("x-nap-segment-index"),
        };
        const contentType = upstream.headers.get("content-type") || "";
        if (upstream.body && isProviderStream(contentType)) {
            let streamingReservationAllowed = true;
            const reservationTrancheCents = reservationEstimateCents;
            const { stream, usagePromise } = meterStreamingBody(upstream.body, provider, async () => {
                if (!streamingReservationAllowed || reservationTrancheCents <= 0) return;
                const extension = await extendProxyUsageReservation(admin, reservationId, reservationTrancheCents);
                if (extension.allowed) {
                    reservationEstimateCents += reservationTrancheCents;
                } else {
                    streamingReservationAllowed = false;
                }
            });
            usagePromise.then(async (metering) => {
                if (!context) return;
                const extension = await extendProxyUsageReservation(
                    admin,
                    reservationId,
                    additionalReservationForReportedCost(metering.providerCostCents, reservationEstimateCents)
                );
                const usageInput: Parameters<typeof finalizeProxyUsageReservation>[2] = {
                    profileId: context.profileId,
                    cliSessionId: context.cliSessionId,
                    modelSlug: publicModel,
                    upstreamModel,
                    reasoningEffort,
                    status: upstream.ok ? "success" : "error",
                    durationMs: Date.now() - startedAt,
                    requestId: clientRequestId,
                    usage: metering.usage,
                    providerCostCents: metering.providerCostCents,
                    generationId: metering.generationId,
                    metadata: requestIdentityMetadata,
                };
                if ((!streamingReservationAllowed || !extension.allowed) && reservationId) {
                    await finalizeProxyUsageOverrun(admin, reservationId, usageInput);
                } else {
                    await finalizeProxyUsageReservation(admin, reservationId, usageInput);
                }
            }).catch(async () => {
                await releaseProxyUsageReservation(admin, reservationId, "released");
            });

            return new Response(stream, {
                status: upstream.status,
                statusText: upstream.statusText,
                headers: responseHeaders(upstream.headers),
            });
        }

        const text = await upstream.text();
        const json = tryParseJson(text);
        const metering = providerMeteringFromResponse(provider, json);
        const extension = await extendProxyUsageReservation(
            admin,
            reservationId,
            additionalReservationForReportedCost(metering.providerCostCents, reservationEstimateCents)
        );
        const usageInput: Parameters<typeof finalizeProxyUsageReservation>[2] = {
            profileId: context.profileId,
            cliSessionId: context.cliSessionId,
            modelSlug: publicModel,
            upstreamModel,
            reasoningEffort,
            status: upstream.ok ? "success" : "error",
            durationMs: Date.now() - startedAt,
            requestId: clientRequestId,
            usage: metering.usage,
            providerCostCents: metering.providerCostCents,
            generationId: metering.generationId,
            metadata: requestIdentityMetadata,
        };
        const finalization = !extension.allowed && reservationId
            ? finalizeProxyUsageOverrun(admin, reservationId, usageInput)
            : finalizeProxyUsageReservation(admin, reservationId, usageInput);
        await finalization.catch((error) => {
            throw proxyUsageError(error);
        });

        return new Response(text, {
            status: upstream.status,
            statusText: upstream.statusText,
            headers: responseHeaders(upstream.headers),
        });
    } catch (error) {
        await releaseProxyUsageReservation(admin, reservationId, "released").catch(() => undefined);
        if (upstreamAttempted && context && publicModel && upstreamModel) {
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

function proxyUsageError(error: unknown) {
    if (error instanceof Error && error.message === "quota_exhausted") {
        return new ProxyAuthError(402, "quota_exhausted", messageForProxyAccessReason("quota_exhausted"));
    }

    return error;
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

function meterStreamingBody(
    body: ReadableStream<Uint8Array>,
    provider: NapProvider,
    reserveNextTranche: () => Promise<void> = async () => undefined
) {
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();
    let buffered = "";
    let metering = providerMeteringFromResponse(provider, null);
    let bytesSinceReservation = 0;
    let resolveUsage: (value: typeof metering) => void;
    const usagePromise = new Promise<typeof metering>((resolve) => {
        resolveUsage = resolve;
    });

    const stream = body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
        async transform(chunk, controller) {
            const text = decoder.decode(chunk, { stream: true });
            buffered += text;
            metering = usageFromStreamBuffer(buffered, metering, provider);
            bytesSinceReservation += chunk.byteLength;
            if (bytesSinceReservation >= 16 * 1024) {
                bytesSinceReservation %= 16 * 1024;
                await reserveNextTranche();
            }
            controller.enqueue(encoder.encode(text));
        },
        flush(controller) {
            const text = decoder.decode();
            if (text) {
                buffered += text;
                metering = usageFromStreamBuffer(buffered, metering, provider);
                controller.enqueue(encoder.encode(text));
            }
            resolveUsage(metering);
        },
    }));

    return { stream, usagePromise };
}

function usageFromStreamBuffer(buffer: string, fallback: ReturnType<typeof providerMeteringFromResponse>, provider: NapProvider) {
    let current = fallback;
    for (const line of buffer.split("\n")) {
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (!data || data === "[DONE]") continue;
        const parsed = tryParseJson(data);
        if (!isPlainRecord(parsed)) continue;
        if (parsed.type === "response.completed" && isPlainRecord(parsed.response)) {
            current = providerMeteringFromResponse(provider, parsed.response);
        } else if (isPlainRecord(parsed.usage)) {
            current = providerMeteringFromResponse(provider, parsed);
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
