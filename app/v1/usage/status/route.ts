import { messageForProxyAccessReason, statusForProxyAccessReason } from "@/lib/proxy/access";
import { authenticateProxyRequest, proxyAuthErrorResponse, ProxyAuthError, readBearerToken } from "@/lib/proxy/auth";
import { hasProxyQuota } from "@/lib/proxy/usage";
import { buildUsageStatusPayload } from "@/lib/proxy/usage-status";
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

        if (!quota.allowed) {
            const reason = quota.reason || "quota_lookup_failed";
            return Response.json({
                error: {
                    code: reason,
                    message: messageForProxyAccessReason(reason),
                },
                diagnostics: quota.diagnostics || null,
            }, {
                status: statusForProxyAccessReason(reason),
                headers: {
                    "Cache-Control": "no-store",
                    Pragma: "no-cache",
                    "X-Nap-Error-Code": reason,
                },
            });
        }

        return Response.json(buildUsageStatusPayload(context, quota), {
            headers: {
                "Cache-Control": "no-store",
                Pragma: "no-cache",
            },
        });
    } catch (error) {
        return proxyAuthErrorResponse(error);
    }
}
