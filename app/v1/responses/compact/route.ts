import { messageForProxyAccessReason, statusForProxyAccessReason } from "@/lib/proxy/access";
import { authenticateProxyRequest, ProxyAuthError, proxyAuthErrorResponse } from "@/lib/proxy/auth";
import { fetchProviderResponse, providerCompactRequestConfig, providerMeteringFromResponse, providerRequestId } from "@/lib/proxy/providers";
import { prepareResponsesBody, ProxyRequestError } from "@/lib/proxy/responses";
import { additionalReservationForReportedCost, assertModelPricingConfigured, authorizeProxyUsageReservation, extendProxyUsageReservation, finalizeProxyUsageOverrun, finalizeProxyUsageReservation, hasProxyQuota, recordProxyUsage, releaseProxyUsageReservation, usageFromOpenAiResponse } from "@/lib/proxy/usage";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getOpenRouterModelRegistry } from "@/lib/proxy/openrouter-models";
import crypto from "crypto";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
    const startedAt = Date.now();
    const admin = createSupabaseAdminClient();
    let context: Awaited<ReturnType<typeof authenticateProxyRequest>> | null = null;
    let publicModel = "";
    let upstreamModel = "";
    let reasoningEffort: string | null = null;
    let reservationId: string | null = null;
    let reservationEstimateCents = 0;
    let upstreamAttempted = false;

    try {
        context = await authenticateProxyRequest(request, admin);
        const body = await request.json() as Record<string, unknown>;
        const prepared = prepareResponsesBody({
            ...body,
            max_output_tokens: body.max_output_tokens ?? 4096,
        }, await getOpenRouterModelRegistry());
        publicModel = prepared.publicModel;
        upstreamModel = prepared.upstreamModel;
        reasoningEffort = prepared.reasoningEffort;
        const compactBody = compactProviderBody(prepared.body);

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
            body: compactBody,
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
        const providerConfig = providerCompactRequestConfig(prepared.provider, request);
        const upstream = await fetchProviderResponse(providerConfig, JSON.stringify(compactBody));
        if (upstream.status === 402) {
            throw new ProxyAuthError(503, "openrouter_credits_exhausted", "Nap's model provider is temporarily unavailable.");
        }

        const text = await upstream.text();
        const json = tryParseJson(text);
        const responseText = upstream.ok ? JSON.stringify(synthesizeCompactResponse(json)) : text;
        const metering = providerMeteringFromResponse(prepared.provider, json);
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
            requestId: providerRequestId(upstream.headers),
            usage: metering.usage,
            providerCostCents: metering.providerCostCents,
            generationId: metering.generationId,
            metadata: { proxy_endpoint: "responses_compact" },
        };
        const finalization = !extension.allowed && reservationId
            ? finalizeProxyUsageOverrun(admin, reservationId, usageInput)
            : finalizeProxyUsageReservation(admin, reservationId, usageInput);
        await finalization.catch((error) => {
            throw proxyUsageError(error);
        });

        return new Response(responseText, {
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
                metadata: {
                    proxy_endpoint: "responses_compact",
                    proxy_error: error instanceof Error ? error.message : "unknown",
                },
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
    headers.set("X-Nap-Proxy", "responses-compact");
    return headers;
}

function compactProviderBody(body: Record<string, unknown>) {
    const compactBody = { ...body };
    compactBody.stream = false;
    compactBody.max_output_tokens = Math.min(Number(body.max_output_tokens) || 4096, 16_384);
    compactBody.instructions = [
        typeof body.instructions === "string" ? body.instructions : "",
        "Summarize the conversation state for another model continuing the same task. Preserve decisions, constraints, pending work, tool results, identifiers, and exact file paths. Do not continue the task or add commentary.",
    ].filter(Boolean).join("\n\n");
    delete compactBody.metadata;
    return compactBody;
}

function synthesizeCompactResponse(value: unknown) {
    const response = value && typeof value === "object" ? value as Record<string, unknown> : {};
    const summary = responseOutputText(response);
    if (!summary) throw new ProxyAuthError(502, "invalid_compaction_response", "The model provider returned an empty compaction summary.");
    return {
        id: typeof response.id === "string" ? response.id : `compact_${crypto.randomUUID()}`,
        output: [{
            type: "message",
            role: "user",
            content: [{ type: "input_text", text: `[Compacted conversation state]\n${summary}` }],
        }],
    };
}

function responseOutputText(response: Record<string, unknown>) {
    if (typeof response.output_text === "string" && response.output_text.trim()) return response.output_text.trim();
    if (!Array.isArray(response.output)) return "";
    return response.output.flatMap((item) => {
        if (!item || typeof item !== "object") return [];
        const content = (item as Record<string, unknown>).content;
        if (!Array.isArray(content)) return [];
        return content.flatMap((part) => {
            if (!part || typeof part !== "object") return [];
            const text = (part as Record<string, unknown>).text;
            return typeof text === "string" ? [text] : [];
        });
    }).join("\n").trim();
}

function tryParseJson(value: string): unknown {
    try {
        return JSON.parse(value);
    } catch {
        return null;
    }
}
