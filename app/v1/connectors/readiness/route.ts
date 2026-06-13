import { connectorReadiness } from "@/lib/connectors/readiness";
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

export async function GET(request: NextRequest) {
    try {
        if (!readBearerToken(request)) {
            throw new ProxyAuthError(401, "missing_authorization", "Login required.");
        }
        const admin = createSupabaseAdminClient();
        const context = await authenticateProxyRequest(request, admin);
        await assertHostedProxyAccess(admin, context);
        return Response.json(
            { connectors: connectorReadiness() },
            { headers: { "Cache-Control": "private, no-store" } }
        );
    } catch (error) {
        return proxyAuthErrorResponse(error);
    }
}
