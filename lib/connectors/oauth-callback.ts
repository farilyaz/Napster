import { decryptCredential, encryptCredential, type EncryptedCredential } from "@/lib/connectors/envelope-encryption";
import { hashOAuthState } from "@/lib/connectors/oauth";
import { loadProviderOAuthSecret } from "@/lib/connectors/provider-secrets";
import {
    parseGrantedScopes,
    parseProviderTokenResponse,
    ProviderResponseError,
} from "@/lib/connectors/provider-responses";
import { ProxyAuthError } from "@/lib/proxy/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type SupabaseAdmin = ReturnType<typeof createSupabaseAdminClient>;

type OAuthTransactionRow = {
    transaction_id: string;
    connector_id: string;
    profile_id: string;
    organization_id: string | null;
    pkce_verifier_ciphertext: string;
    pkce_nonce: string;
    pkce_encryption_algorithm: "AES-256-GCM";
    pkce_key_version: string;
    redirect_uri: string;
    requested_scopes: string[];
    return_uri: string | null;
};

type ConnectorDefinitionRow = {
    id: string;
    connector_key: string;
    provider: string;
    token_url: string;
    configuration: {
        identityUrl?: string;
        identityIdField?: string;
        identityDisplayNameField?: string;
        identityMethod?: "GET" | "POST";
        identityBody?: string | null;
        identityRootField?: string | null;
        identityHeaders?: Record<string, string>;
        tokenClientAuth?: "client_secret_post" | "client_secret_basic";
    } | null;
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
        !configuration?.identityUrl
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
    const providerSecret = loadProviderOAuthSecret(connector.provider);
    const tokens = await exchangeAuthorizationCode(connector, transaction, code, verifier, providerSecret);
    const identity = await fetchProviderIdentity(configuration, tokens.access_token);
    const grantedScopes = validateGrantedScopes(connector.provider, tokens.scope, transaction.requested_scopes);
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
        p_nonce: bytea(encrypted.nonce),
        p_encryption_algorithm: encrypted.encryptionAlgorithm,
        p_key_version: encrypted.keyVersion,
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

export async function cancelConnectorOAuth(admin: SupabaseAdmin, state: string) {
    const transaction = await consumeTransaction(admin, state);
    return { returnUri: transaction.return_uri };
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
        .select("id, connector_key, provider, token_url, configuration")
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
    providerSecret: { clientId: string; clientSecret: string }
) {
    const tokenUrl = new URL(connector.token_url);
    if (tokenUrl.protocol !== "https:") throw callbackError("connector_oauth_not_configured", "Connector token URL is invalid.");
    const body = new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: transaction.redirect_uri,
        code_verifier: Buffer.from(verifier).toString("utf8"),
    });
    const headers: Record<string, string> = {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
    };
    if (connector.configuration?.tokenClientAuth === "client_secret_basic") {
        headers.Authorization = `Basic ${Buffer.from(`${providerSecret.clientId}:${providerSecret.clientSecret}`).toString("base64")}`;
    } else {
        body.set("client_id", providerSecret.clientId);
        body.set("client_secret", providerSecret.clientSecret);
    }
    const response = await fetch(tokenUrl, {
        method: "POST",
        headers,
        body,
        signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw callbackError("provider_token_exchange_failed", "Provider authorization failed.");
    const value = await response.json();
    try {
        return parseProviderTokenResponse(connector.provider, value);
    } catch (error) {
        if (!(error instanceof ProviderResponseError)) throw error;
        throw callbackError("provider_token_exchange_failed", "Provider returned an invalid token response.");
    }
}

async function fetchProviderIdentity(
    configuration: NonNullable<ConnectorDefinitionRow["configuration"]>,
    accessToken: string
) {
    const identityUrl = new URL(configuration.identityUrl || "");
    if (identityUrl.protocol !== "https:") throw callbackError("connector_oauth_not_configured", "Connector identity URL is invalid.");
    const response = await fetch(identityUrl, {
        method: configuration.identityMethod || "GET",
        headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: "application/json",
            ...(configuration.identityBody ? { "Content-Type": "application/json" } : {}),
            ...configuration.identityHeaders,
        },
        body: configuration.identityBody || undefined,
        signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw callbackError("provider_identity_failed", "Could not verify the provider account.");
    const payload = await response.json() as Record<string, unknown>;
    const identity = resolveObjectPath(payload, configuration.identityRootField) || payload;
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

function resolveObjectPath(value: unknown, path?: string | null): Record<string, unknown> | null {
    if (!path) return value && typeof value === "object" ? value as Record<string, unknown> : null;
    let current: unknown = value;
    for (const segment of path.split(".")) {
        if (!current || typeof current !== "object") return null;
        current = (current as Record<string, unknown>)[segment];
    }
    return current && typeof current === "object" ? current as Record<string, unknown> : null;
}

function validateGrantedScopes(provider: string, scope: string | undefined, requested: string[]) {
    const granted = parseGrantedScopes(provider, scope, requested);
    const requestedSet = new Set(requested);
    if (granted.some((value) => !requestedSet.has(value))) {
        throw callbackError("provider_scope_mismatch", "Provider granted unexpected permissions.");
    }
    return granted;
}

function transactionEnvelope(row: OAuthTransactionRow): EncryptedCredential {
    return {
        ciphertext: parseBytea(row.pkce_verifier_ciphertext),
        nonce: parseBytea(row.pkce_nonce),
        encryptionAlgorithm: row.pkce_encryption_algorithm,
        keyVersion: row.pkce_key_version,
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
