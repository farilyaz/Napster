import { assertHostedProxyAccess } from "@/lib/proxy/access";
import { authenticateProxyRequest, proxyAuthErrorResponse, ProxyAuthError, readBearerToken } from "@/lib/proxy/auth";
import { configuredUpstream, forwardToUpstream, upstreamUrl } from "@/lib/proxy/forward";
import { MCP_UPSTREAM } from "@/lib/proxy/hosted-tools";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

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
