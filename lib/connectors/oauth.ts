import crypto from "node:crypto";

const OAUTH_TRANSACTION_TTL_MS = 10 * 60 * 1000;
const RESERVED_AUTHORIZATION_PARAMS = new Set([
    "client_id",
    "code_challenge",
    "code_challenge_method",
    "redirect_uri",
    "response_type",
    "scope",
    "state",
]);

export type OAuthProviderConfig = {
    authorizationUrl: string;
    clientId: string;
    scopes: string[];
    scopeSeparator?: " " | ",";
    extraAuthorizationParams?: Record<string, string>;
};

export type OAuthTransaction = {
    state: string;
    stateHash: string;
    pkceVerifier: string;
    pkceChallenge: string;
    redirectUri: string;
    returnUri: string | null;
    expiresAt: Date;
};

export function createOAuthTransaction(returnUri?: string | null): OAuthTransaction {
    const redirectUri = connectorOAuthRedirectUri();
    const state = crypto.randomBytes(32).toString("base64url");
    const pkceVerifier = crypto.randomBytes(64).toString("base64url");
    return {
        state,
        stateHash: hashOAuthState(state),
        pkceVerifier,
        pkceChallenge: crypto.createHash("sha256").update(pkceVerifier).digest("base64url"),
        redirectUri,
        returnUri: normalizeReturnUri(returnUri),
        expiresAt: new Date(Date.now() + OAUTH_TRANSACTION_TTL_MS),
    };
}

export function buildProviderAuthorizationUrl(
    provider: OAuthProviderConfig,
    transaction: OAuthTransaction
) {
    const url = new URL(provider.authorizationUrl);
    if (url.protocol !== "https:") throw new OAuthConfigurationError("Provider authorization URL must use HTTPS.");

    const params = new URLSearchParams({
        client_id: provider.clientId,
        response_type: "code",
        redirect_uri: transaction.redirectUri,
        scope: provider.scopes.join(provider.scopeSeparator || " "),
        state: transaction.state,
        code_challenge: transaction.pkceChallenge,
        code_challenge_method: "S256",
    });
    for (const [key, value] of Object.entries(provider.extraAuthorizationParams || {})) {
        if (RESERVED_AUTHORIZATION_PARAMS.has(key)) {
            throw new OAuthConfigurationError(`Provider parameter ${key} is reserved.`);
        }
        params.set(key, value);
    }
    url.search = params.toString();
    return url.toString();
}

export function hashOAuthState(state: string) {
    return crypto.createHash("sha256").update(state, "utf8").digest("hex");
}

export function normalizeReturnUri(value?: string | null) {
    if (!value) return null;
    const base = new URL("https://nap-code.com");
    const url = new URL(value, base);
    if (!isNapWebHost(url.hostname) || url.protocol !== "https:" || !url.pathname.startsWith("/apps/")) {
        throw new OAuthConfigurationError("OAuth return URI is not allowed.");
    }
    return url.toString();
}

export class OAuthConfigurationError extends Error {}

function connectorOAuthRedirectUri() {
    const configured = process.env.CONNECTOR_OAUTH_REDIRECT_URI;
    if (!configured) throw new OAuthConfigurationError("Connector OAuth redirect URI is not configured.");
    const url = new URL(configured);
    if (url.protocol !== "https:" || !isNapWebHost(url.hostname) || url.pathname !== "/v1/connectors/oauth/callback") {
        throw new OAuthConfigurationError("Connector OAuth redirect URI is invalid.");
    }
    return url.toString();
}

function isNapWebHost(hostname: string) {
    return hostname === "nap-code.com" || hostname === "www.nap-code.com";
}
