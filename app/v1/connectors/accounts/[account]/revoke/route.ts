import { revokeConnectorAccount } from "@/lib/connectors/revocation";
import { authenticateBrowserConnectorRequest } from "@/lib/connectors/browser-auth";
import { assertHostedProxyAccess } from "@/lib/proxy/access";
import {
    authenticateProxyRequest,
    proxyAuthErrorResponse,
    ProxyAuthError,
    readBearerToken,
} from "@/lib/proxy/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ account: string }> }
) {
    try {
        if (!readBearerToken(request)) throw new ProxyAuthError(401, "missing_authorization", "Login required.");
        const { account } = await params;
        if (!UUID.test(account)) {
            throw new ProxyAuthError(404, "connector_account_not_found", "Connector account is not available.");
        }

        const admin = createSupabaseAdminClient();
        const context = request.headers.get("x-nap-auth-mode") === "browser"
            ? await authenticateBrowserConnectorRequest(request)
            : await authenticateProxyRequest(request, admin);
        if ("cliSessionId" in context) await assertHostedProxyAccess(admin, context);
        await revokeConnectorAccount(admin, context, account);
        return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
    } catch (error) {
        return proxyAuthErrorResponse(error);
    }
}
