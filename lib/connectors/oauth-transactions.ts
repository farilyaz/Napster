import crypto from "node:crypto";
import { encryptCredential } from "@/lib/connectors/envelope-encryption";
import {
    buildProviderAuthorizationUrl,
    createOAuthTransaction,
    type OAuthProviderConfig,
} from "@/lib/connectors/oauth";
import { ProxyAuthError, type ProxyAuthContext } from "@/lib/proxy/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type SupabaseAdmin = ReturnType<typeof createSupabaseAdminClient>;

type ConnectorDefinitionRow = {
    id: string;
    connector_key: string;
    auth_type: "oauth2_pkce" | "oauth2";
    authorization_url: string;
    default_scopes: string[];
    configuration: {
        clientId?: string;
        extraAuthorizationParams?: Record<string, string>;
    } | null;
};

export async function startConnectorOAuth(
    admin: SupabaseAdmin,
    context: ProxyAuthContext,
    connectorKey: string,
    returnUri?: string | null
) {
    const connector = await readActiveOAuthConnector(admin, connectorKey);
    const transactionId = crypto.randomUUID();
    const transaction = createOAuthTransaction(returnUri);
    const encryptionContext = {
        purpose: "connector-oauth-pkce",
        transactionId,
        connectorKey: connector.connector_key,
    };
    const encryptedVerifier = await encryptCredential(
        Buffer.from(transaction.pkceVerifier, "utf8"),
        encryptionContext
    );

    const { error } = await admin.from("connector_oauth_transactions").insert({
        id: transactionId,
        connector_id: connector.id,
        profile_id: context.profileId,
        organization_id: null,
        state_hash: transaction.stateHash,
        pkce_verifier_ciphertext: bytea(encryptedVerifier.ciphertext),
        pkce_encrypted_data_key: bytea(encryptedVerifier.encryptedDataKey),
        pkce_nonce: bytea(encryptedVerifier.nonce),
        pkce_encryption_algorithm: encryptedVerifier.encryptionAlgorithm,
        pkce_kms_key_id: encryptedVerifier.kmsKeyId,
        redirect_uri: transaction.redirectUri,
        requested_scopes: connector.default_scopes,
        return_uri: transaction.returnUri,
        expires_at: transaction.expiresAt.toISOString(),
    });
    if (error) {
        throw new ProxyAuthError(503, "oauth_transaction_store_failed", "Could not start connector authorization.");
    }

    return {
        authorizationUrl: buildProviderAuthorizationUrl(providerConfig(connector), transaction),
        expiresAt: transaction.expiresAt.toISOString(),
    };
}

async function readActiveOAuthConnector(admin: SupabaseAdmin, connectorKey: string) {
    const { data, error } = await admin
        .from("connector_definitions")
        .select("id, connector_key, auth_type, authorization_url, default_scopes, configuration, plugin_catalog!inner(scope_status, certification_status)")
        .eq("connector_key", connectorKey)
        .eq("status", "active")
        .eq("plugin_catalog.scope_status", "included")
        .eq("plugin_catalog.certification_status", "certified")
        .maybeSingle<ConnectorDefinitionRow>();
    if (error) {
        throw new ProxyAuthError(503, "connector_lookup_failed", "Could not load connector configuration.");
    }
    if (!data || !["oauth2", "oauth2_pkce"].includes(data.auth_type) || !data.authorization_url) {
        throw new ProxyAuthError(404, "connector_not_found", "Connector is not available.");
    }
    if (!data.configuration?.clientId) {
        throw new ProxyAuthError(503, "connector_oauth_not_configured", "Connector authorization is not configured.");
    }
    return data;
}

function providerConfig(connector: ConnectorDefinitionRow): OAuthProviderConfig {
    return {
        authorizationUrl: connector.authorization_url,
        clientId: connector.configuration?.clientId || "",
        scopes: connector.default_scopes,
        extraAuthorizationParams: connector.configuration?.extraAuthorizationParams,
    };
}

function bytea(value: Uint8Array) {
    return `\\x${Buffer.from(value).toString("hex")}`;
}
