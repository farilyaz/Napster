import { assertHostedProxyAccess } from "@/lib/proxy/access";
import { authenticateProxyRequest, proxyAuthErrorResponse, ProxyAuthError, readBearerToken } from "@/lib/proxy/auth";
import { configuredUpstream, forwardToUpstream, upstreamUrl } from "@/lib/proxy/forward";
import { PLUGIN_UPSTREAM } from "@/lib/proxy/hosted-tools";
import { assertAllowedPluginProxyPath } from "@/lib/proxy/plugins";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { NextRequest } from "next/server";

export async function handlePluginProxy(
    request: NextRequest,
    pathPrefix: string,
    pathParts: string[] | undefined
) {
    try {
        if (!readBearerToken(request)) {
            throw new ProxyAuthError(401, "missing_authorization", "Login required.");
        }
        const method = request.method.toUpperCase();
        const path = assertAllowedPluginProxyPath(method, [pathPrefix, ...(pathParts || [])]);
        const admin = createSupabaseAdminClient();
        const context = await authenticateProxyRequest(request, admin);
        await assertHostedProxyAccess(admin, context);

        const upstream = configuredUpstream(PLUGIN_UPSTREAM);
        const url = upstreamUrl(upstream.baseUrl, [path], new URL(request.url).search);
        return await forwardToUpstream(request, url, upstream.bearerToken, "plugins");
    } catch (error) {
        return proxyAuthErrorResponse(error);
    }
}
