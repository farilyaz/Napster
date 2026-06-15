import { decryptCredential, encryptCredential, type EncryptedCredential } from "@/lib/connectors/envelope-encryption";
import { parseProviderTokenResponse, ProviderResponseError } from "@/lib/connectors/provider-responses";
import { loadProviderOAuthSecret } from "@/lib/connectors/provider-secrets";
import { ProxyAuthError } from "@/lib/proxy/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type SupabaseAdmin = ReturnType<typeof createSupabaseAdminClient>;

export type RefreshableConnectorAccount = {
    id: string;
    profile_id: string | null;
    provider_account_id: string;
    connector_definitions: {
        connector_key: string;
        provider: string;
        token_url: string;
        configuration: {
            tokenClientAuth?: "client_secret_post" | "client_secret_basic";
        } | null;
    };
    connector_credentials: CredentialRow | null;
};

type CredentialRow = {
    ciphertext: string;
    nonce: string;
    encryption_algorithm: "AES-256-GCM";
    key_version: string;
    credential_version: number;
    expires_at: string | null;
    refresh_after: string | null;
};

export async function resolveConnectorAccessToken(
    admin: SupabaseAdmin,
    account: RefreshableConnectorAccount
) {
    const credential = account.connector_credentials;
    if (!credential?.key_version) throw reconnectError();
    const tokens = await decryptTokens(account, credential);
    if (!credentialNeedsRefresh(credential.expires_at, credential.refresh_after)) {
        return tokens.access_token;
    }
    if (!tokens.refresh_token) {
        await markReconnectRequired(admin, account.id, "refresh_token_missing");
        throw reconnectError();
    }

    const refreshed = await refreshTokens(admin, account, tokens.refresh_token);
    const expiresAt = tokenExpiry(refreshed.expires_in);
    const refreshAfter = refreshTime(expiresAt);
    const encrypted = await encryptCredential(
        Buffer.from(JSON.stringify(refreshed), "utf8"),
        credentialContext(account)
    );
    const { data, error } = await admin.rpc("rotate_connector_credentials", {
        p_connector_account_id: account.id,
        p_expected_version: credential.credential_version,
        p_ciphertext: bytea(encrypted.ciphertext),
        p_nonce: bytea(encrypted.nonce),
        p_encryption_algorithm: encrypted.encryptionAlgorithm,
        p_key_version: encrypted.keyVersion,
        p_expires_at: expiresAt?.toISOString() || null,
        p_refresh_after: refreshAfter?.toISOString() || null,
    });
    if (error) throw refreshError("connector_credential_store_failed", "Could not update connector credentials.");
    if (data !== true) return readCurrentAccessToken(admin, account);
    return refreshed.access_token;
}

export function credentialNeedsRefresh(
    expiresAt: string | null,
    refreshAfter: string | null,
    now = Date.now()
) {
    const refreshAt = refreshAfter ? Date.parse(refreshAfter) : NaN;
    if (Number.isFinite(refreshAt) && refreshAt <= now) return true;
    const expires = expiresAt ? Date.parse(expiresAt) : NaN;
    return Number.isFinite(expires) && expires <= now + 60_000;
}

async function refreshTokens(
    admin: SupabaseAdmin,
    account: RefreshableConnectorAccount,
    refreshToken: string
) {
    const connector = account.connector_definitions;
    const endpoint = new URL(connector.token_url);
    if (endpoint.protocol !== "https:") throw reconnectError();
    const secret = loadProviderOAuthSecret(connector.provider);
    const body = new URLSearchParams({ grant_type: "refresh_token", refresh_token: refreshToken });
    const headers = new Headers({ Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" });
    if (connector.configuration?.tokenClientAuth === "client_secret_basic") {
        headers.set("Authorization", `Basic ${Buffer.from(`${secret.clientId}:${secret.clientSecret}`).toString("base64")}`);
    } else {
        body.set("client_id", secret.clientId);
        body.set("client_secret", secret.clientSecret);
    }

    const response = await fetch(endpoint, { method: "POST", headers, body, signal: AbortSignal.timeout(15_000) });
    if (!response.ok) {
        if ([400, 401, 403].includes(response.status)) {
            await markReconnectRequired(admin, account.id, "refresh_rejected");
            throw reconnectError();
        }
        throw refreshError("provider_refresh_failed", "Provider credential refresh failed.");
    }
    try {
        return parseProviderTokenResponse(connector.provider, await response.json(), refreshToken);
    } catch (error) {
        if (!(error instanceof ProviderResponseError)) throw error;
        await markReconnectRequired(admin, account.id, "refresh_response_invalid");
        throw reconnectError();
    }
}

async function readCurrentAccessToken(admin: SupabaseAdmin, account: RefreshableConnectorAccount) {
    const { data, error } = await admin
        .from("connector_credentials")
        .select("ciphertext, nonce, encryption_algorithm, key_version, credential_version, expires_at, refresh_after")
        .eq("connector_account_id", account.id)
        .maybeSingle<CredentialRow>();
    if (error || !data) throw refreshError("connector_credential_conflict", "Connector credentials changed during refresh.");
    return (await decryptTokens(account, data)).access_token;
}

async function decryptTokens(account: RefreshableConnectorAccount, credential: CredentialRow) {
    const plaintext = await decryptCredential(credentialEnvelope(credential), credentialContext(account));
    try {
        return parseProviderTokenResponse(account.connector_definitions.provider, JSON.parse(Buffer.from(plaintext).toString("utf8")));
    } catch {
        throw refreshError("connector_credentials_invalid", "Connector credentials are invalid.");
    }
}

async function markReconnectRequired(admin: SupabaseAdmin, accountId: string, reason: string) {
    await admin.rpc("mark_connector_reconnect_required", {
        p_connector_account_id: accountId,
        p_reason: reason,
    });
}

function credentialContext(account: RefreshableConnectorAccount) {
    return {
        purpose: "connector-credential",
        connectorKey: account.connector_definitions.connector_key,
        profileId: account.profile_id || "",
        providerAccountId: account.provider_account_id,
    };
}

function credentialEnvelope(row: CredentialRow): EncryptedCredential {
    return {
        ciphertext: parseBytea(row.ciphertext),
        nonce: parseBytea(row.nonce),
        encryptionAlgorithm: row.encryption_algorithm,
        keyVersion: row.key_version,
    };
}

function parseBytea(value: string) {
    if (!value.startsWith("\\x") || !/^[a-f0-9]+$/i.test(value.slice(2))) throw reconnectError();
    return Buffer.from(value.slice(2), "hex");
}

function bytea(value: Uint8Array) {
    return `\\x${Buffer.from(value).toString("hex")}`;
}

function tokenExpiry(expiresIn?: number) {
    return expiresIn ? new Date(Date.now() + expiresIn * 1000) : null;
}

function refreshTime(expiresAt: Date | null) {
    if (!expiresAt) return null;
    const lifetime = expiresAt.getTime() - Date.now();
    return new Date(Date.now() + Math.max(60_000, lifetime * 0.8));
}

function reconnectError() {
    return refreshError("connector_reconnect_required", "Reconnect this provider before using its tools.");
}

function refreshError(code: string, message: string) {
    return new ProxyAuthError(409, code, message);
}
