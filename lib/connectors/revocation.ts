import { decryptCredential, type EncryptedCredential } from "@/lib/connectors/envelope-encryption";
import { loadProviderOAuthSecret } from "@/lib/connectors/provider-secrets";
import { ProxyAuthError, type ProxyAuthContext } from "@/lib/proxy/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type SupabaseAdmin = ReturnType<typeof createSupabaseAdminClient>;

type ConnectorAccountRow = {
    id: string;
    profile_id: string | null;
    organization_id: string | null;
    provider_account_id: string;
    connector_definitions: {
        connector_key: string;
        revocation_url: string | null;
        configuration: {
            clientId?: string;
            clientSecretArn?: string;
            revocationClientAuth?: "client_secret_basic" | "client_secret_post" | "none";
            revocationTokenParam?: string;
        } | null;
    };
    connector_credentials: {
        ciphertext: string;
        encrypted_data_key: string;
        nonce: string;
        encryption_algorithm: "AES-256-GCM";
        kms_key_id: string;
    } | null;
};

type StoredTokens = {
    access_token?: string;
    refresh_token?: string;
};

export async function revokeConnectorAccount(
    admin: SupabaseAdmin,
    context: ProxyAuthContext,
    accountId: string
) {
    const account = await readOwnedAccount(admin, context, accountId);
    await revokeAtProvider(account);

    const { data, error } = await admin.rpc("revoke_connector_account", {
        p_connector_account_id: account.id,
        p_profile_id: context.profileId,
        p_organization_id: context.organizationId,
    });
    if (error || data !== true) {
        throw new ProxyAuthError(409, "connector_revoke_conflict", "Connector account could not be revoked.");
    }
}

async function readOwnedAccount(admin: SupabaseAdmin, context: ProxyAuthContext, accountId: string) {
    let query = admin
        .from("connector_accounts")
        .select("id, profile_id, organization_id, provider_account_id, connector_definitions!inner(connector_key, revocation_url, configuration), connector_credentials(ciphertext, encrypted_data_key, nonce, encryption_algorithm, kms_key_id)")
        .eq("id", accountId)
        .is("revoked_at", null);
    query = context.organizationId
        ? query.eq("organization_id", context.organizationId)
        : query.eq("profile_id", context.profileId).is("organization_id", null);
    const { data, error } = await query.maybeSingle<ConnectorAccountRow>();
    if (error) throw new ProxyAuthError(503, "connector_lookup_failed", "Could not load connector account.");
    if (!data) throw new ProxyAuthError(404, "connector_account_not_found", "Connector account is not available.");
    return data;
}

async function revokeAtProvider(account: ConnectorAccountRow) {
    const connector = account.connector_definitions;
    if (!connector.revocation_url) return;
    if (!account.connector_credentials) {
        throw new ProxyAuthError(409, "connector_credentials_missing", "Connector credentials are unavailable.");
    }

    const endpoint = new URL(connector.revocation_url);
    if (endpoint.protocol !== "https:") {
        throw new ProxyAuthError(503, "connector_revocation_not_configured", "Connector revocation is not configured.");
    }
    const encrypted = credentialEnvelope(account.connector_credentials);
    const plaintext = await decryptCredential(encrypted, {
        purpose: "connector-credential",
        connectorKey: connector.connector_key,
        profileId: account.profile_id || "",
        providerAccountId: account.provider_account_id,
    });
    const tokens = parseStoredTokens(plaintext);
    const token = tokens.refresh_token || tokens.access_token;
    if (!token) throw new ProxyAuthError(409, "connector_credentials_invalid", "Connector credentials are invalid.");

    const configuration = connector.configuration || {};
    const body = new URLSearchParams({ [configuration.revocationTokenParam || "token"]: token });
    const headers = new Headers({ Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" });
    await applyClientAuthentication(configuration, body, headers);
    const response = await fetch(endpoint, { method: "POST", headers, body, signal: AbortSignal.timeout(15_000) });
    if (!response.ok) {
        throw new ProxyAuthError(502, "provider_revocation_failed", "Provider credential revocation failed.");
    }
}

async function applyClientAuthentication(
    configuration: NonNullable<ConnectorAccountRow["connector_definitions"]["configuration"]>,
    body: URLSearchParams,
    headers: Headers
) {
    const method = configuration.revocationClientAuth || "none";
    if (method === "none") return;
    if (!configuration.clientId || !configuration.clientSecretArn) {
        throw new ProxyAuthError(503, "connector_revocation_not_configured", "Connector revocation is not configured.");
    }
    const { clientSecret } = await loadProviderOAuthSecret(configuration.clientSecretArn);
    if (method === "client_secret_basic") {
        headers.set("Authorization", `Basic ${Buffer.from(`${configuration.clientId}:${clientSecret}`).toString("base64")}`);
    } else {
        body.set("client_id", configuration.clientId);
        body.set("client_secret", clientSecret);
    }
}

function parseStoredTokens(value: Uint8Array): StoredTokens {
    try {
        const parsed = JSON.parse(Buffer.from(value).toString("utf8")) as StoredTokens;
        if (typeof parsed !== "object" || !parsed) throw new Error();
        return parsed;
    } catch {
        throw new ProxyAuthError(409, "connector_credentials_invalid", "Connector credentials are invalid.");
    }
}

function credentialEnvelope(row: NonNullable<ConnectorAccountRow["connector_credentials"]>): EncryptedCredential {
    return {
        ciphertext: parseBytea(row.ciphertext),
        encryptedDataKey: parseBytea(row.encrypted_data_key),
        nonce: parseBytea(row.nonce),
        encryptionAlgorithm: row.encryption_algorithm,
        kmsKeyId: row.kms_key_id,
    };
}

function parseBytea(value: string) {
    if (!value.startsWith("\\x") || !/^[a-f0-9]+$/i.test(value.slice(2))) {
        throw new ProxyAuthError(409, "connector_credentials_invalid", "Connector credentials are invalid.");
    }
    return Buffer.from(value.slice(2), "hex");
}
