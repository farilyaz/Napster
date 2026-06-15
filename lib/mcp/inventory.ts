import { ProxyAuthError, type ProxyAuthContext } from "@/lib/proxy/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hasConnectorAdapter } from "@/lib/connectors/sdk";
import { registerBuiltInConnectorAdapters } from "@/lib/connectors/built-in-adapters";

registerBuiltInConnectorAdapters();

type SupabaseAdmin = ReturnType<typeof createSupabaseAdminClient>;

export type NapMcpTool = {
    name: string;
    title: string;
    description: string;
    inputSchema: Record<string, unknown>;
    outputSchema?: Record<string, unknown>;
    annotations: {
        readOnlyHint: boolean;
        destructiveHint: boolean;
        idempotentHint: boolean;
        openWorldHint: boolean;
    };
    _meta: {
        "nap/connector": string;
        "nap/account": string;
        "nap/scopes": string[];
        "nap/requiresConfirmation": boolean;
        connector_id: string;
        connector_name: string;
        connector_description: string;
    };
};

type AccountRow = {
    id: string;
    granted_scopes: string[];
    connector_definitions: {
        connector_key: string;
        plugin_catalog: {
            display_name: string;
            description: string;
        };
        connector_tools: Array<{
            tool_name: string;
            adapter_key: string;
            title: string;
            description: string;
            input_schema: Record<string, unknown>;
            output_schema: Record<string, unknown> | null;
            read_only: boolean;
            destructive: boolean;
            idempotent: boolean;
            externally_visible: boolean;
            requires_confirmation: boolean;
        }>;
    };
};

export async function loadNapMcpTools(
    admin: SupabaseAdmin,
    context: ProxyAuthContext
): Promise<NapMcpTool[]> {
    let query = admin
        .from("connector_accounts")
        .select("id, granted_scopes, connector_definitions!inner(connector_key, status, plugin_catalog!inner(scope_status, certification_status, display_name, description), connector_tools!inner(tool_name, adapter_key, title, description, input_schema, output_schema, read_only, destructive, idempotent, externally_visible, requires_confirmation, status))")
        .eq("status", "active")
        .is("revoked_at", null)
        .eq("connector_definitions.status", "active")
        .eq("connector_definitions.plugin_catalog.scope_status", "included")
        .in("connector_definitions.plugin_catalog.certification_status", ["configured", "certified"])
        .eq("connector_definitions.connector_tools.status", "active");
    query = context.organizationId
        ? query.eq("organization_id", context.organizationId)
        : query.eq("profile_id", context.profileId).is("organization_id", null);

    const { data, error } = await query;
    if (error) throw new ProxyAuthError(503, "connector_inventory_failed", "Could not load connector tools.");
    return normalizeInventory((data || []) as unknown as AccountRow[]);
}

export function normalizeInventory(accounts: AccountRow[]): NapMcpTool[] {
    return accounts.flatMap((account) => account.connector_definitions.connector_tools
        .filter((tool) => hasConnectorAdapter(tool.adapter_key))
        .map((tool) => ({
        name: `${account.connector_definitions.connector_key}__${tool.tool_name}`,
        title: tool.title,
        description: tool.description,
        inputSchema: tool.input_schema,
        ...(tool.output_schema ? { outputSchema: tool.output_schema } : {}),
        annotations: {
            readOnlyHint: tool.read_only,
            destructiveHint: tool.destructive,
            idempotentHint: tool.idempotent,
            openWorldHint: tool.externally_visible,
        },
        _meta: {
            "nap/connector": account.connector_definitions.connector_key,
            "nap/account": account.id,
            "nap/scopes": account.granted_scopes,
            "nap/requiresConfirmation": tool.requires_confirmation,
            connector_id: account.connector_definitions.connector_key,
            connector_name: account.connector_definitions.plugin_catalog.display_name,
            connector_description: account.connector_definitions.plugin_catalog.description,
        },
        }))).sort((left, right) => left.name.localeCompare(right.name));
}
