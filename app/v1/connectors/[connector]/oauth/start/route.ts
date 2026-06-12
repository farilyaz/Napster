import { startConnectorOAuth } from "@/lib/connectors/oauth-transactions";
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

const CONNECTOR_KEY = /^nap_connector_[a-f0-9]{16}$/;

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ connector: string }> }
) {
    try {
        if (!readBearerToken(request)) {
            throw new ProxyAuthError(401, "missing_authorization", "Login required.");
        }
        const { connector } = await params;
        if (!CONNECTOR_KEY.test(connector)) {
            throw new ProxyAuthError(404, "connector_not_found", "Connector is not available.");
        }

        const body = await readBody(request);
        const admin = createSupabaseAdminClient();
        const context = request.headers.get("x-nap-auth-mode") === "browser"
            ? await authenticateBrowserConnectorRequest(request)
            : await authenticateProxyRequest(request, admin);
        if ("cliSessionId" in context) {
            await assertHostedProxyAccess(admin, context);
        }
        const result = await startConnectorOAuth(admin, context, connector, body.returnUri);

        return Response.json(result, {
            headers: { "Cache-Control": "no-store" },
        });
    } catch (error) {
        return proxyAuthErrorResponse(error);
    }
}

async function readBody(request: NextRequest): Promise<{ returnUri?: string }> {
    try {
        const body = await request.json();
        if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error();
        if ("returnUri" in body && typeof body.returnUri !== "string") throw new Error();
        return { returnUri: body.returnUri };
    } catch {
        throw new ProxyAuthError(400, "invalid_request", "Invalid connector authorization request.");
    }
}
