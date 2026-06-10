import { messageForProxyAccessReason, statusForProxyAccessReason } from "@/lib/proxy/access";
import { authenticateProxyRequest, proxyAuthErrorResponse, ProxyAuthError, readBearerToken } from "@/lib/proxy/auth";
import { hostedToolsConfigStatus } from "@/lib/proxy/hosted-tools";
import { NAP_PROXY_MODELS } from "@/lib/proxy/models";
import { lookupModelPricing } from "@/lib/proxy/pricing";
import { providerConfigStatus } from "@/lib/proxy/providers";
import { hasProxyQuota } from "@/lib/proxy/usage";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
    try {
        if (!readBearerToken(request)) {
            throw new ProxyAuthError(401, "missing_authorization", "Login required.");
        }

        const admin = createSupabaseAdminClient();
        const context = await authenticateProxyRequest(request, admin);
        const readiness = await hostedReadinessDiagnostics(admin);
        const quota = await hasProxyQuota(admin, context.profileId, context.cliSessionId);
        const diagnostics = hostedToolsDiagnostics(
            Boolean(quota.allowed),
            quota.reason || null,
            quota.diagnostics || null
        );
        if (!quota.allowed) {
            const reason = quota.reason || "quota_lookup_failed";
            return Response.json({
                error: {
                    code: reason,
                    message: messageForProxyAccessReason(reason),
                },
                diagnostics,
                readiness,
            }, {
                status: statusForProxyAccessReason(reason),
                headers: {
                    "Cache-Control": "no-store",
                    Pragma: "no-cache",
                    "X-Nap-Error-Code": reason,
                },
            });
        }

        return Response.json({
            status: "ok",
            diagnostics,
            auth: {
                profileId: context.profileId,
                cliSessionId: context.cliSessionId,
                organizationId: context.organizationId,
            },
            access: {
                accountKind: quota.accountKind,
                accessGrantId: quota.accessGrantId,
                organizationId: quota.organizationId,
                organizationMemberId: quota.organizationMemberId,
                seatLimit: quota.seatLimit,
                budgetCents: quota.budgetCents,
                usedCents: quota.usedCents,
                remainingCents: quota.remainingCents,
                tokenLimitTokens: quota.tokenLimitTokens,
                tokenUsedTokens: quota.tokenUsedTokens,
                tokenRemainingTokens: quota.tokenRemainingTokens,
            },
            proxy: hostedToolsConfigStatus(),
            providers: providerConfigStatus(),
            readiness,
        }, {
            headers: {
                "Cache-Control": "no-store",
                Pragma: "no-cache",
            },
        });
    } catch (error) {
        return proxyAuthErrorResponse(error);
    }
}

export async function hostedReadinessDiagnostics(admin: ReturnType<typeof createSupabaseAdminClient>) {
    return {
        providers: providerConfigStatus(),
        proxy: hostedToolsConfigStatus(),
        pricing: await modelPricingDiagnostics(admin),
    };
}

async function modelPricingDiagnostics(admin: ReturnType<typeof createSupabaseAdminClient>) {
    const upstreams = Array.from(new Set(NAP_PROXY_MODELS.map((model) => model.defaultUpstreamModel)));
    const rows = [];
    for (const upstreamModel of upstreams) {
        try {
            const pricing = await lookupModelPricing(admin, upstreamModel, {
                inputTokens: 0,
                cachedInputTokens: 0,
                uncachedInputTokens: 0,
                outputTokens: 0,
                reasoningOutputTokens: 0,
                totalTokens: 0,
            });
            rows.push({ upstreamModel, configured: Boolean(pricing) });
        } catch {
            rows.push({ upstreamModel, configured: false });
        }
    }

    return {
        configured: rows.every((row) => row.configured),
        rows,
    };
}

function hostedToolsDiagnostics(
    allowed: boolean,
    reason: string | null,
    resolverDiagnostics: Record<string, unknown> | null
) {
    return {
        ...(resolverDiagnostics || {}),
        auth_ok: true,
        resolver_ok: allowed || reason !== "access_schema_missing",
        session_ok: allowed || !["session_lookup_failed", "session_not_found", "session_revoked"].includes(reason || ""),
        access_grant_ok: allowed || !["access_required", "access_lookup_failed", "access_schema_missing"].includes(reason || ""),
        membership_ok: allowed || !["membership_lookup_failed", "membership_required"].includes(reason || ""),
        organization_ok: allowed || !["organization_lookup_failed"].includes(reason || ""),
        seat_ok: allowed || reason !== "seat_limit_exceeded",
        balance_ok: allowed || reason !== "quota_exhausted",
        pricing_ok: null,
    };
}
