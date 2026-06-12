import { decryptCredential, encryptCredential, type EncryptedCredential } from "@/lib/connectors/envelope-encryption";
import { hashOAuthState } from "@/lib/connectors/oauth";
import { loadProviderOAuthSecret } from "@/lib/connectors/provider-secrets";
import { ProxyAuthError } from "@/lib/proxy/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type SupabaseAdmin = ReturnType<typeof createSupabaseAdminClient>;

type OAuthTransactionRow = {
    transaction_id: string;
    connector_id: string;
    profile_id: string;
    organization_id: string | null;
    pkce_verifier_ciphertext: string;
    pkce_encrypted_data_key: string;
    pkce_nonce: string;
    pkce_encryption_algorithm: "AES-256-GCM";
    pkce_kms_key_id: string;
    redirect_uri: string;
    requested_scopes: string[];
    return_uri: string | null;
};

type ConnectorDefinitionRow = {
    id: string;
    connector_key: string;
    token_url: string;
    configuration: {
        clientId?: string;
        clientSecretArn?: string;
        identityUrl?: string;
        identityIdField?: string;
        identityDisplayNameField?: string;
    } | null;
};

type OAuthTokenResponse = {
    access_token: string;
    refresh_token?: string;
    token_type?: string;
    expires_in?: number;
    scope?: string;
};

export async function completeConnectorOAuth(
    admin: SupabaseAdmin,
    state: string,
    code: string
) {
    const transaction = await consumeTransaction(admin, state);
    if (transaction.organization_id || !transaction.profile_id) {
        throw callbackError("oauth_owner_unsupported", "Organization connector authorization is not available yet.");
    }
    const connector = await readConnector(admin, transaction.connector_id);
    const configuration = connector.configuration;
    if (
        !configuration?.clientId
        || !configuration.clientSecretArn
        || !configuration.identityUrl
        || !configuration.identityIdField
    ) {
        throw callbackError("connector_oauth_not_configured", "Connector authorization is not configured.");
    }

    const pkceContext = {
        purpose: "connector-oauth-pkce",
        transactionId: transaction.transaction_id,
        connectorKey: connector.connector_key,
    };
    const verifier = await decryptCredential(transactionEnvelope(transaction), pkceContext);
    const providerSecret = await loadProviderOAuthSecret(configuration.clientSecretArn);
    const tokens = await exchangeAuthorizationCode(connector, transaction, code, verifier, providerSecret.clientSecret);
    const identity = await fetchProviderIdentity(configuration, tokens.access_token);
    const grantedScopes = validateGrantedScopes(tokens.scope, transaction.requested_scopes);
    const credentialContext = {
        purpose: "connector-credential",
        connectorKey: connector.connector_key,
        profileId: transaction.profile_id,
        providerAccountId: identity.id,
    };
    const encrypted = await encryptCredential(Buffer.from(JSON.stringify(tokens), "utf8"), credentialContext);
    const expiresAt = tokenExpiry(tokens.expires_in);
    const refreshAfter = expiresAt ? new Date(Date.now() + Math.max(60_000, (expiresAt.getTime() - Date.now()) * 0.8)) : null;

    const { data, error } = await admin.rpc("store_connector_account_credentials", {
        p_connector_id: connector.id,
        p_profile_id: transaction.profile_id,
        p_provider_account_id: identity.id,
        p_display_name: identity.displayName,
        p_granted_scopes: grantedScopes,
        p_metadata: {},
        p_ciphertext: bytea(encrypted.ciphertext),
        p_encrypted_data_key: bytea(encrypted.encryptedDataKey),
        p_nonce: bytea(encrypted.nonce),
        p_encryption_algorithm: encrypted.encryptionAlgorithm,
        p_kms_key_id: encrypted.kmsKeyId,
        p_expires_at: expiresAt?.toISOString() || null,
        p_refresh_after: refreshAfter?.toISOString() || null,
    });
    if (error || typeof data !== "string") {
        throw callbackError("connector_credential_store_failed", "Could not save connector credentials.");
    }

    return {
        connectorAccountId: data,
        returnUri: transaction.return_uri,
    };
}

async function consumeTransaction(admin: SupabaseAdmin, state: string) {
    if (!state || state.length > 512) throw callbackError("invalid_oauth_state", "Authorization state is invalid.");
    const { data, error } = await admin.rpc("consume_connector_oauth_transaction", {
        p_state_hash: hashOAuthState(state),
    });
    const row = Array.isArray(data) ? data[0] : null;
    if (error || !row) throw callbackError("invalid_oauth_state", "Authorization state expired or was already used.");
    return row as OAuthTransactionRow;
}

async function readConnector(admin: SupabaseAdmin, connectorId: string) {
    const { data, error } = await admin
        .from("connector_definitions")
        .select("id, connector_key, token_url, configuration")
        .eq("id", connectorId)
        .eq("status", "active")
        .maybeSingle<ConnectorDefinitionRow>();
    if (error || !data?.token_url) {
        throw callbackError("connector_not_found", "Connector is not available.");
    }
    return data;
}

async function exchangeAuthorizationCode(
    connector: ConnectorDefinitionRow,
    transaction: OAuthTransactionRow,
    code: string,
    verifier: Uint8Array,
    clientSecret: string
) {
    const tokenUrl = new URL(connector.token_url);
    if (tokenUrl.protocol !== "https:") throw callbackError("connector_oauth_not_configured", "Connector token URL is invalid.");
    const response = await fetch(tokenUrl, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
        body: new URLSearchParams({
            grant_type: "authorization_code",
            code,
            redirect_uri: transaction.redirect_uri,
            client_id: connector.configuration?.clientId || "",
            client_secret: clientSecret,
            code_verifier: Buffer.from(verifier).toString("utf8"),
        }),
        signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw callbackError("provider_token_exchange_failed", "Provider authorization failed.");
    const value = await response.json() as Partial<OAuthTokenResponse>;
    if (typeof value.access_token !== "string" || !value.access_token) {
        throw callbackError("provider_token_exchange_failed", "Provider returned an invalid token response.");
    }
    return value as OAuthTokenResponse;
}

async function fetchProviderIdentity(
    configuration: NonNullable<ConnectorDefinitionRow["configuration"]>,
    accessToken: string
) {
    const identityUrl = new URL(configuration.identityUrl || "");
    if (identityUrl.protocol !== "https:") throw callbackError("connector_oauth_not_configured", "Connector identity URL is invalid.");
    const response = await fetch(identityUrl, {
        headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
        signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw callbackError("provider_identity_failed", "Could not verify the provider account.");
    const identity = await response.json() as Record<string, unknown>;
    const id = identity[configuration.identityIdField || ""];
    const displayName = configuration.identityDisplayNameField
        ? identity[configuration.identityDisplayNameField]
        : null;
    if (typeof id !== "string" && typeof id !== "number") {
        throw callbackError("provider_identity_failed", "Provider returned an invalid account identity.");
    }
    return {
        id: String(id),
        displayName: typeof displayName === "string" ? displayName : String(id),
    };
}

function validateGrantedScopes(scope: string | undefined, requested: string[]) {
    if (!scope) return requested;
    const granted = [...new Set(scope.split(/\s+/).filter(Boolean))].sort();
    const requestedSet = new Set(requested);
    if (granted.some((value) => !requestedSet.has(value))) {
        throw callbackError("provider_scope_mismatch", "Provider granted unexpected permissions.");
    }
    return granted;
}

function transactionEnvelope(row: OAuthTransactionRow): EncryptedCredential {
    return {
        ciphertext: parseBytea(row.pkce_verifier_ciphertext),
        encryptedDataKey: parseBytea(row.pkce_encrypted_data_key),
        nonce: parseBytea(row.pkce_nonce),
        encryptionAlgorithm: row.pkce_encryption_algorithm,
        kmsKeyId: row.pkce_kms_key_id,
    };
}

function parseBytea(value: string) {
    if (!value.startsWith("\\x") || !/^[a-f0-9]+$/i.test(value.slice(2))) {
        throw callbackError("invalid_oauth_state", "Authorization state is invalid.");
    }
    return Buffer.from(value.slice(2), "hex");
}

function bytea(value: Uint8Array) {
    return `\\x${Buffer.from(value).toString("hex")}`;
}

function tokenExpiry(expiresIn?: number) {
    return typeof expiresIn === "number" && expiresIn > 0
        ? new Date(Date.now() + expiresIn * 1000)
        : null;
}

function callbackError(code: string, message: string) {
    const status = code === "connector_not_found" ? 404 : code === "invalid_oauth_state" ? 400 : 502;
    return new ProxyAuthError(status, code, message);
}
