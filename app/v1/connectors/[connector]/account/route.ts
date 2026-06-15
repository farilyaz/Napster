import { authenticateBrowserConnectorRequest } from "@/lib/connectors/browser-auth";
import { proxyAuthErrorResponse, ProxyAuthError } from "@/lib/proxy/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const CONNECTOR_KEY = /^nap_connector_[a-f0-9]{16}$/;

type AccountRow = {
    id: string;
    display_name: string | null;
    granted_scopes: string[];
    status: string;
    last_verified_at: string | null;
    connector_definitions: {
        plugin_catalog: { certification_status: string };
        connector_tools: Array<{ status: string }>;
    };
};

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ connector: string }> }
) {
    try {
        const { connector } = await params;
        if (!CONNECTOR_KEY.test(connector)) {
            throw new ProxyAuthError(404, "connector_not_found", "Connector is not available.");
        }
        const context = await authenticateBrowserConnectorRequest(request);
        const admin = createSupabaseAdminClient();
        const { data, error } = await admin
            .from("connector_accounts")
            .select("id, display_name, granted_scopes, status, last_verified_at, connector_definitions!inner(connector_key, plugin_catalog!inner(certification_status), connector_tools(status))")
            .eq("profile_id", context.profileId)
            .is("organization_id", null)
            .is("revoked_at", null)
            .eq("connector_definitions.connector_key", connector)
            .order("connected_at", { ascending: false })
            .limit(1)
            .maybeSingle<AccountRow>();
        if (error) throw new ProxyAuthError(503, "connector_lookup_failed", "Could not load connector account.");
        if (!data) return Response.json({ connected: false }, noStore());

        const certified = data.connector_definitions.plugin_catalog.certification_status === "certified";
        return Response.json({
            connected: data.status === "active",
            account: {
                id: data.id,
                displayName: data.display_name,
                status: data.status,
                scopes: data.granted_scopes,
                health: data.status === "active" && certified ? "ready" : data.status === "active" ? "awaiting_certification" : "reconnect_required",
                toolCount: certified
                    ? data.connector_definitions.connector_tools.filter((tool) => tool.status === "active").length
                    : 0,
                lastVerifiedAt: data.last_verified_at,
            },
        }, noStore());
    } catch (error) {
        return proxyAuthErrorResponse(error);
    }
}

function noStore() {
    return { headers: { "Cache-Control": "no-store" } };
}
