import { listCertifiedMarketplacePlugins } from "@/lib/marketplace/catalog";
import { cliDirectoryItem, parseCliPluginOperation } from "@/lib/marketplace/cli-protocol";
import { assertHostedProxyAccess } from "@/lib/proxy/access";
import { authenticateProxyRequest, proxyAuthErrorResponse, ProxyAuthError, readBearerToken } from "@/lib/proxy/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { NextRequest } from "next/server";

export async function handleCliPluginRequest(
    request: NextRequest,
    pathPrefix: string,
    pathParts: string[] | undefined
) {
    try {
        if (!readBearerToken(request)) {
            throw new ProxyAuthError(401, "missing_authorization", "Login required.");
        }
        const operation = parseCliPluginOperation(request.method, [pathPrefix, ...(pathParts || [])]);
        const admin = createSupabaseAdminClient();
        const context = await authenticateProxyRequest(request, admin);
        await assertHostedProxyAccess(admin, context);

        if (operation.kind === "list") {
            return Response.json({
                plugins: listCertifiedMarketplacePlugins().map(cliDirectoryItem),
                pagination: { next_page_token: null },
            });
        }

        throw new ProxyAuthError(
            503,
            "plugin_operation_unavailable",
            "This Nap marketplace operation is not available yet."
        );
    } catch (error) {
        return proxyAuthErrorResponse(error);
    }
}
