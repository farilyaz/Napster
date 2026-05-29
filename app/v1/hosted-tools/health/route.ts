import { messageForProxyAccessReason, statusForProxyAccessReason } from "@/lib/proxy/access";
import { authenticateProxyRequest, proxyAuthErrorResponse, ProxyAuthError, readBearerToken } from "@/lib/proxy/auth";
import { hostedToolsConfigStatus } from "@/lib/proxy/hosted-tools";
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
        const quota = await hasProxyQuota(admin, context.profileId, context.cliSessionId);
        const diagnostics = hostedToolsDiagnostics(Boolean(quota.allowed), quota.reason || null);
        if (!quota.allowed) {
            const reason = quota.reason || "quota_lookup_failed";
            return Response.json({
                error: {
                    code: reason,
                    message: messageForProxyAccessReason(reason),
                },
                diagnostics,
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
            proxy: hostedToolsConfigStatus(),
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

function hostedToolsDiagnostics(allowed: boolean, reason: string | null) {
    return {
        auth_ok: true,
        session_ok: allowed || !["session_lookup_failed", "session_not_found", "session_revoked"].includes(reason || ""),
        membership_ok: allowed || !["organization_required", "membership_lookup_failed", "membership_required"].includes(reason || ""),
        organization_ok: allowed || !["organization_required", "organization_lookup_failed"].includes(reason || ""),
        subscription_ok: allowed || !["subscription_lookup_failed", "subscription_required"].includes(reason || ""),
        balance_ok: allowed || reason !== "quota_exhausted",
        pricing_ok: null,
    };
}
