import { readCertifiedMarketplacePlugin } from "@/lib/marketplace/catalog";
import { marketplaceErrorResponse } from "@/lib/marketplace/http";
import { assertHostedProxyAccess } from "@/lib/proxy/access";
import { authenticateProxyRequest, ProxyAuthError, readBearerToken } from "@/lib/proxy/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ plugin: string }> }
) {
    try {
        if (!readBearerToken(request)) {
            throw new ProxyAuthError(401, "missing_authorization", "Login required.");
        }
        const admin = createSupabaseAdminClient();
        const context = await authenticateProxyRequest(request, admin);
        await assertHostedProxyAccess(admin, context);
        const { plugin } = await params;

        return Response.json({ plugin: readCertifiedMarketplacePlugin(plugin) });
    } catch (error) {
        return marketplaceErrorResponse(error);
    }
}
