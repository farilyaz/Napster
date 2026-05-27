import { assertHostedProxyAccess } from "@/lib/proxy/access";
import { authenticateProxyRequest, proxyAuthErrorResponse, ProxyAuthError, readBearerToken } from "@/lib/proxy/auth";
import { configuredUpstream, forwardToUpstream, upstreamUrl } from "@/lib/proxy/forward";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MCP_UPSTREAM = {
    baseUrlEnv: "NAP_APPS_MCP_UPSTREAM_URL",
    bearerTokenEnv: "NAP_APPS_MCP_UPSTREAM_BEARER_TOKEN",
    unavailableCode: "mcp_proxy_unavailable",
    unavailableMessage: "Hosted MCP apps are not configured.",
};

export async function POST(request: NextRequest) {
    return handleMcpProxy(request);
}

export async function GET(request: NextRequest) {
    return handleMcpProxy(request);
}

export async function DELETE(request: NextRequest) {
    return handleMcpProxy(request);
}

async function handleMcpProxy(request: NextRequest) {
    try {
        if (!readBearerToken(request)) {
            throw new ProxyAuthError(401, "missing_authorization", "Login required.");
        }
        const admin = createSupabaseAdminClient();
        const context = await authenticateProxyRequest(request, admin);
        await assertHostedProxyAccess(admin, context);

        const upstream = configuredUpstream(MCP_UPSTREAM);
        const url = upstreamUrl(upstream.baseUrl, [], new URL(request.url).search);
        return await forwardToUpstream(request, url, upstream.bearerToken, "mcp-apps");
    } catch (error) {
        return proxyAuthErrorResponse(error);
    }
}
