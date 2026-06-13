import crypto from "node:crypto";
import { decryptCredential, type EncryptedCredential } from "@/lib/connectors/envelope-encryption";
import { connectorAdapter, createExecutionIdentity } from "@/lib/connectors/sdk";
import { registerBuiltInConnectorAdapters } from "@/lib/connectors/built-in-adapters";
import { ProxyAuthError, type ProxyAuthContext } from "@/lib/proxy/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type SupabaseAdmin = ReturnType<typeof createSupabaseAdminClient>;

registerBuiltInConnectorAdapters();

type ToolRow = {
    id: string;
    profile_id: string | null;
    organization_id: string | null;
    provider_account_id: string;
    granted_scopes: string[];
    connector_credentials: {
        ciphertext: string;
        nonce: string;
        encryption_algorithm: "AES-256-GCM";
        key_version: string;
    } | null;
    connector_definitions: {
        connector_key: string;
        connector_tools: Array<{
            tool_name: string;
            adapter_key: string;
            input_schema: Record<string, unknown>;
            required_scopes: string[];
            requires_confirmation: boolean;
        }>;
    };
};

export async function executeNapMcpTool(
    admin: SupabaseAdmin,
    context: ProxyAuthContext,
    qualifiedName: string,
    input: Record<string, unknown>,
    confirmed: boolean
) {
    const parsed = parseQualifiedToolName(qualifiedName);
    const account = await readToolAccount(admin, context, parsed.connectorKey, parsed.toolName);
    const tool = account.connector_definitions.connector_tools[0];
    if (!tool) throw executionError("tool_not_found", "Connector tool is not available.");
    if (tool.requires_confirmation && !confirmed) {
        throw executionError("confirmation_required", "This connector action requires explicit confirmation.");
    }
    assertRequiredScopes(account.granted_scopes, tool.required_scopes);
    assertRequiredInput(tool.input_schema, input);
    if (!account.connector_credentials?.key_version) {
        throw executionError("connector_reconnect_required", "Connector credentials must be reconnected.");
    }

    const tokens = parseTokens(await decryptCredential(credentialEnvelope(account.connector_credentials), {
        purpose: "connector-credential",
        connectorKey: account.connector_definitions.connector_key,
        profileId: account.profile_id || "",
        providerAccountId: account.provider_account_id,
    }));
    const identity = createExecutionIdentity(crypto.randomUUID(), crypto.randomUUID());
    const adapter = connectorAdapter(tool.adapter_key);

    await audit(admin, context, account.id, qualifiedName, identity.requestId, "allowed");
    try {
        const result = await adapter.execute(input, {
            connectorKey: account.connector_definitions.connector_key,
            connectorAccountId: account.id,
            providerAccountId: account.provider_account_id,
            accessToken: tokens.access_token,
            grantedScopes: account.granted_scopes,
            requestId: identity.requestId,
            idempotencyKey: identity.idempotencyKey,
            confirmed,
        });
        await audit(admin, context, account.id, qualifiedName, identity.requestId, "succeeded");
        return result;
    } catch (error) {
        await audit(admin, context, account.id, qualifiedName, identity.requestId, "failed");
        throw error;
    }
}

async function readToolAccount(
    admin: SupabaseAdmin,
    context: ProxyAuthContext,
    connectorKey: string,
    toolName: string
) {
    let query = admin
        .from("connector_accounts")
        .select("id, profile_id, organization_id, provider_account_id, granted_scopes, connector_credentials(ciphertext, nonce, encryption_algorithm, key_version), connector_definitions!inner(connector_key, status, plugin_catalog!inner(scope_status, certification_status), connector_tools!inner(tool_name, adapter_key, input_schema, required_scopes, requires_confirmation, status))")
        .eq("status", "active")
        .is("revoked_at", null)
        .eq("connector_definitions.connector_key", connectorKey)
        .eq("connector_definitions.status", "active")
        .eq("connector_definitions.plugin_catalog.scope_status", "included")
        .eq("connector_definitions.plugin_catalog.certification_status", "certified")
        .eq("connector_definitions.connector_tools.tool_name", toolName)
        .eq("connector_definitions.connector_tools.status", "active")
        .limit(2);
    query = context.organizationId
        ? query.eq("organization_id", context.organizationId)
        : query.eq("profile_id", context.profileId).is("organization_id", null);
    const { data, error } = await query;
    if (error) throw executionError("connector_lookup_failed", "Could not load connector tool.");
    if (!data?.length) throw executionError("tool_not_found", "Connector tool is not available.");
    if (data.length > 1) throw executionError("account_selection_required", "Select a connector account before running this tool.");
    return data[0] as unknown as ToolRow;
}

function parseQualifiedToolName(value: string) {
    const separator = value.indexOf("__");
    if (separator < 1 || separator === value.length - 2) {
        throw executionError("invalid_tool_name", "Connector tool name is invalid.");
    }
    return { connectorKey: value.slice(0, separator), toolName: value.slice(separator + 2) };
}

function assertRequiredScopes(granted: string[], required: string[]) {
    const grantedSet = new Set(granted);
    if (required.some((scope) => !grantedSet.has(scope))) {
        throw executionError("insufficient_scope", "Reconnect this provider to approve the required permissions.");
    }
}

function assertRequiredInput(schema: Record<string, unknown>, input: Record<string, unknown>) {
    const required = Array.isArray(schema.required) ? schema.required : [];
    if (required.some((key) => typeof key === "string" && input[key] === undefined)) {
        throw executionError("invalid_tool_input", "Connector tool input is missing required fields.");
    }
}

function credentialEnvelope(row: NonNullable<ToolRow["connector_credentials"]>): EncryptedCredential {
    return {
        ciphertext: parseBytea(row.ciphertext),
        nonce: parseBytea(row.nonce),
        encryptionAlgorithm: row.encryption_algorithm,
        keyVersion: row.key_version,
    };
}

function parseTokens(value: Uint8Array) {
    try {
        const tokens = JSON.parse(Buffer.from(value).toString("utf8")) as { access_token?: unknown };
        if (typeof tokens.access_token !== "string" || !tokens.access_token) throw new Error();
        return { access_token: tokens.access_token };
    } catch {
        throw executionError("connector_credentials_invalid", "Connector credentials are invalid.");
    }
}

function parseBytea(value: string) {
    if (!value.startsWith("\\x") || !/^[a-f0-9]+$/i.test(value.slice(2))) {
        throw executionError("connector_credentials_invalid", "Connector credentials are invalid.");
    }
    return Buffer.from(value.slice(2), "hex");
}

async function audit(
    admin: SupabaseAdmin,
    context: ProxyAuthContext,
    accountId: string,
    toolName: string,
    requestId: string,
    outcome: "allowed" | "succeeded" | "failed"
) {
    await admin.from("connector_audit_events").insert({
        profile_id: context.profileId,
        organization_id: context.organizationId,
        connector_account_id: accountId,
        event_type: "connector.tool.execute",
        tool_name: toolName,
        request_id: requestId,
        outcome,
        metadata: {},
    });
}

function executionError(code: string, message: string) {
    return new ProxyAuthError(409, code, message);
}
