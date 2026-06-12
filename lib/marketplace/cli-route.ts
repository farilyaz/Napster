import { listCertifiedMarketplacePlugins } from "@/lib/marketplace/catalog";
import { cliDirectoryItem, parseCliPluginOperation } from "@/lib/marketplace/cli-protocol";
import {
    installCliPlugin,
    listCliPluginInstallations,
    uninstallCliPlugin,
} from "@/lib/marketplace/installations";
import { readCliPluginDetail } from "@/lib/marketplace/releases";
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
        if (operation.kind === "installed") {
            return Response.json({
                plugins: await listCliPluginInstallations(admin, context),
                pagination: { next_page_token: null },
            });
        }
        if (operation.kind === "detail") {
            return Response.json(await readCliPluginDetail(admin, operation.plugin));
        }
        if (operation.kind === "install") {
            return Response.json(await installCliPlugin(admin, context, operation.plugin));
        }
        if (operation.kind === "uninstall") {
            return Response.json(await uninstallCliPlugin(admin, context, operation.plugin));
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
