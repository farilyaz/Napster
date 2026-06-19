import type { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { cliAuthIssuer } from "@/lib/auth-domain";
import crypto from "crypto";

export const CLI_CLIENT_ID = "app_EMoamEEZ73f0CkXaXp7hrann";
export const CLI_ALLOWED_REDIRECT_URIS = new Set([
    "http://localhost:1455/auth/callback",
    "http://localhost:1457/auth/callback",
    "http://127.0.0.1:1455/auth/callback",
    "http://127.0.0.1:1457/auth/callback",
]);

const CODE_TTL_MS = 5 * 60 * 1000;
const ACCESS_TOKEN_TTL_SECONDS = 60 * 60;
export const CLI_HOSTED_TOOL_SCOPES = [
    "model-proxy:chat.completions",
    "model-proxy:models.read",
    "hosted-tools:mcp.apps",
    "hosted-tools:plugins.read",
    "hosted-tools:plugins.write",
];

export type CliAuthorizeParams = {
    clientId: string;
    redirectUri: string;
    codeChallenge: string;
    codeChallengeMethod: "S256";
    state: string | null;
    scope: string | null;
};

type SupabaseAdmin = ReturnType<typeof createSupabaseAdminClient>;

type CliOauthCodeRow = {
    id: string;
    profile_id: string;
    client_id: string;
    redirect_uri: string;
    code_challenge: string;
    code_challenge_method: string;
    scope: string | null;
    expires_at: string;
    consumed_at: string | null;
};

type CliSessionRow = {
    id: string;
    profile_id: string;
    organization_id: string | null;
    refresh_token_hash: string | null;
    refresh_token_expires_at: string | null;
    revoked_at: string | null;
};

type TokenUser = {
    id: string;
    email?: string | null;
};

export class CliOAuthError extends Error {
    status: number;
    code: string;

    constructor(status: number, code: string, message: string) {
        super(message);
        this.status = status;
        this.code = code;
    }
}

export function jsonOAuthError(error: unknown) {
    if (error instanceof CliOAuthError) {
        return Response.json(
            { error: error.code, error_description: error.message, code: error.code },
            { status: error.status }
        );
    }

    if (error instanceof Error && /CLI_AUTH_JWT_SECRET|SUPABASE_SERVICE_ROLE_KEY|NEXT_PUBLIC_SUPABASE_URL|NEXT_PUBLIC_SUPABASE_ANON_KEY/.test(error.message)) {
        return Response.json(
            {
                error: "server_error",
                error_description: "Nap CLI auth is not configured on this deployment.",
                code: "server_error",
            },
            { status: 500 }
        );
    }

    return Response.json(
        { error: "server_error", error_description: "Could not complete CLI authentication." },
        { status: 500 }
    );
}

export function readCliAuthorizeParams(searchParams: URLSearchParams): CliAuthorizeParams {
    const responseType = searchParams.get("response_type");
    const clientId = searchParams.get("client_id") || "";
    const redirectUri = searchParams.get("redirect_uri") || "";
    const codeChallenge = searchParams.get("code_challenge") || "";
    const codeChallengeMethod = searchParams.get("code_challenge_method") || "";

    if (responseType !== "code") {
        throw new CliOAuthError(400, "unsupported_response_type", "Nap CLI login requires response_type=code.");
    }

    validateClientAndRedirect(clientId, redirectUri);

    if (!codeChallenge || codeChallengeMethod !== "S256") {
        throw new CliOAuthError(400, "invalid_request", "Nap CLI login requires S256 PKCE.");
    }

    return {
        clientId,
        redirectUri,
        codeChallenge,
        codeChallengeMethod: "S256",
        state: searchParams.get("state"),
        scope: searchParams.get("scope"),
    };
}

export function validateClientAndRedirect(clientId: string, redirectUri: string) {
    if (clientId !== CLI_CLIENT_ID) {
        throw new CliOAuthError(400, "invalid_client", "Unknown Nap CLI client.");
    }

    if (!CLI_ALLOWED_REDIRECT_URIS.has(redirectUri)) {
        throw new CliOAuthError(400, "invalid_redirect_uri", "Unsupported Nap CLI redirect URI.");
    }
}

export function appendCliParams(target: URL, params: CliAuthorizeParams) {
    target.searchParams.set("mode", "cli");
    target.searchParams.set("response_type", "code");
    target.searchParams.set("client_id", params.clientId);
    target.searchParams.set("redirect_uri", params.redirectUri);
    target.searchParams.set("code_challenge", params.codeChallenge);
    target.searchParams.set("code_challenge_method", params.codeChallengeMethod);
    if (params.state) target.searchParams.set("state", params.state);
    if (params.scope) target.searchParams.set("scope", params.scope);
}

export function readCliParamsFromSearch(searchParams: URLSearchParams) {
    if (searchParams.get("mode") !== "cli") return null;
    return readCliAuthorizeParams(searchParams);
}

export function buildCliCallbackUrl(redirectUri: string, code: string, state?: string | null) {
    const callbackUrl = new URL(redirectUri);
    callbackUrl.searchParams.set("code", code);
    if (state) callbackUrl.searchParams.set("state", state);
    return callbackUrl.toString();
}

export async function createCliAuthorizationCode(
    admin: SupabaseAdmin,
    user: TokenUser,
    params: CliAuthorizeParams
) {
    const code = randomSecret(32);
    const expiresAt = new Date(Date.now() + CODE_TTL_MS).toISOString();
    const { error } = await admin.from("cli_oauth_codes").insert({
        profile_id: user.id,
        code_hash: hashSecret(code),
        client_id: params.clientId,
        redirect_uri: params.redirectUri,
        code_challenge: params.codeChallenge,
        code_challenge_method: params.codeChallengeMethod,
        state: params.state,
        scope: params.scope,
        expires_at: expiresAt,
        metadata: {
            email: user.email || null,
        },
    });

    if (error) {
        if (isMissingCliAuthSchema(error)) {
            throw new CliOAuthError(500, "cli_auth_not_deployed", "Nap CLI auth database is not deployed yet. Apply the callback branch Supabase schema and retry.");
        }

        throw new CliOAuthError(500, "server_error", "Could not create a Nap CLI login code.");
    }

    return code;
}

export async function exchangeAuthorizationCode(
    admin: SupabaseAdmin,
    input: {
        code: string;
        redirectUri: string;
        clientId: string;
        codeVerifier: string;
    }
) {
    validateClientAndRedirect(input.clientId, input.redirectUri);

    const { data, error } = await admin
        .from("cli_oauth_codes")
        .select("id, profile_id, client_id, redirect_uri, code_challenge, code_challenge_method, scope, expires_at, consumed_at")
        .eq("code_hash", hashSecret(input.code))
        .maybeSingle<CliOauthCodeRow>();

    if (error) {
        if (isMissingCliAuthSchema(error)) {
            throw new CliOAuthError(500, "cli_auth_not_deployed", "Nap CLI auth database is not deployed yet. Apply the callback branch Supabase schema and retry.");
        }

        throw new CliOAuthError(500, "server_error", "Could not read the Nap CLI login code.");
    }

    if (!data || data.consumed_at) {
        throw new CliOAuthError(400, "invalid_grant", "The Nap CLI login code is invalid or already used.");
    }

    if (new Date(data.expires_at).getTime() <= Date.now()) {
        throw new CliOAuthError(400, "invalid_grant", "The Nap CLI login code expired.");
    }

    validateClientAndRedirect(data.client_id, data.redirect_uri);
    if (data.client_id !== input.clientId || data.redirect_uri !== input.redirectUri) {
        throw new CliOAuthError(400, "invalid_grant", "The Nap CLI login request does not match the issued code.");
    }

    if (!verifyPkce(data.code_challenge, input.codeVerifier)) {
        throw new CliOAuthError(400, "invalid_grant", "The Nap CLI PKCE verifier is invalid.");
    }

    const consumedAt = new Date().toISOString();
    const { data: consumed, error: consumeError } = await admin
        .from("cli_oauth_codes")
        .update({ consumed_at: consumedAt })
        .eq("id", data.id)
        .is("consumed_at", null)
        .select("id")
        .maybeSingle();

    if (consumeError || !consumed) {
        if (isMissingCliAuthSchema(consumeError)) {
            throw new CliOAuthError(500, "cli_auth_not_deployed", "Nap CLI auth database is not deployed yet. Apply the callback branch Supabase schema and retry.");
        }

        throw new CliOAuthError(400, "invalid_grant", "The Nap CLI login code is invalid or already used.");
    }

    const user = await getUserById(admin, data.profile_id);
    return createCliTokenSession(admin, user, data.scope);
}

export async function refreshCliTokenSession(admin: SupabaseAdmin, refreshToken: string, clientId: string) {
    if (clientId !== CLI_CLIENT_ID) {
        throw new CliOAuthError(400, "invalid_client", "Unknown Nap CLI client.");
    }

    const { data, error } = await admin
        .from("cli_sessions")
        .select("id, profile_id, organization_id, refresh_token_hash, refresh_token_expires_at, revoked_at")
        .eq("refresh_token_hash", hashSecret(refreshToken))
        .maybeSingle<CliSessionRow>();

    if (error) {
        if (isMissingCliAuthSchema(error)) {
            throw new CliOAuthError(500, "cli_auth_not_deployed", "Nap CLI auth database is not deployed yet. Apply the callback branch Supabase schema and retry.");
        }

        throw new CliOAuthError(500, "server_error", "Could not read the Nap CLI session.");
    }

    if (!data || data.revoked_at) {
        throw new CliOAuthError(400, "invalid_grant", "The Nap CLI refresh token is invalid.");
    }

    if (isCliRefreshSessionExpired(data.refresh_token_expires_at)) {
        throw new CliOAuthError(400, "refresh_token_expired", "The Nap CLI refresh token expired.");
    }

    const user = await getUserById(admin, data.profile_id);
    const tokenSet = createTokenSet(user, data.id, data.organization_id);
    const newRefreshToken = randomSecret(48);

    const { error: updateError } = await admin
        .from("cli_sessions")
        .update({
            refresh_token_hash: hashSecret(newRefreshToken),
            refresh_token_expires_at: null,
            last_seen_at: new Date().toISOString(),
        })
        .eq("id", data.id)
        .eq("refresh_token_hash", hashSecret(refreshToken));

    if (updateError) {
        if (isMissingCliAuthSchema(updateError)) {
            throw new CliOAuthError(500, "cli_auth_not_deployed", "Nap CLI auth database is not deployed yet. Apply the callback branch Supabase schema and retry.");
        }

        throw new CliOAuthError(500, "server_error", "Could not refresh the Nap CLI session.");
    }

    return {
        ...tokenSet,
        refresh_token: newRefreshToken,
    };
}

export async function revokeCliToken(admin: SupabaseAdmin, token: string) {
    const tokenHash = hashSecret(token);
    await admin
        .from("cli_sessions")
        .update({
            revoked_at: new Date().toISOString(),
            status: "revoked",
            ended_at: new Date().toISOString(),
        })
        .eq("refresh_token_hash", tokenHash);
}

export function parseTokenRequest(body: URLSearchParams | Record<string, unknown>) {
    const get = (key: string) => body instanceof URLSearchParams ? body.get(key) : readString(body[key]);
    return {
        grantType: get("grant_type") || "",
        code: get("code") || "",
        redirectUri: get("redirect_uri") || "",
        clientId: get("client_id") || "",
        codeVerifier: get("code_verifier") || "",
        refreshToken: get("refresh_token") || "",
    };
}

export function parseRevokeRequest(body: URLSearchParams | Record<string, unknown>) {
    const get = (key: string) => body instanceof URLSearchParams ? body.get(key) : readString(body[key]);
    return {
        token: get("token") || "",
        clientId: get("client_id") || CLI_CLIENT_ID,
    };
}

async function createCliTokenSession(admin: SupabaseAdmin, user: TokenUser, scope: string | null) {
    const refreshToken = randomSecret(48);
    const organizationId = await resolveDefaultCliOrganization(admin, user.id);
    const { data, error } = await admin
        .from("cli_sessions")
        .insert({
            profile_id: user.id,
            organization_id: organizationId,
            refresh_token_hash: hashSecret(refreshToken),
            refresh_token_expires_at: null,
            last_seen_at: new Date().toISOString(),
            auth_method: "browser",
            metadata: {
                scope,
                email: user.email || null,
                organization_id: organizationId,
            },
        })
        .select("id")
        .single<{ id: string }>();

    if (error || !data) {
        if (isMissingCliAuthSchema(error)) {
            throw new CliOAuthError(500, "cli_auth_not_deployed", "Nap CLI auth database is not deployed yet. Apply the callback branch Supabase schema and retry.");
        }

        throw new CliOAuthError(500, "server_error", "Could not create a Nap CLI session.");
    }

    return {
        ...createTokenSet(user, data.id, organizationId),
        refresh_token: refreshToken,
    };
}

async function getUserById(admin: SupabaseAdmin, profileId: string): Promise<TokenUser> {
    const { data, error } = await admin.auth.admin.getUserById(profileId);
    if (error || !data.user) {
        throw new CliOAuthError(400, "invalid_grant", "The Nap account for this CLI login no longer exists.");
    }

    return {
        id: data.user.id,
        email: data.user.email,
    };
}

async function resolveDefaultCliOrganization(admin: SupabaseAdmin, profileId: string) {
    const { data: profile } = await admin
        .from("profiles")
        .select("default_organization_id")
        .eq("id", profileId)
        .maybeSingle<{ default_organization_id: string | null }>();

    if (profile?.default_organization_id) {
        const { data: member } = await admin
            .from("organization_members")
            .select("organization_id")
            .eq("organization_id", profile.default_organization_id)
            .eq("profile_id", profileId)
            .eq("is_active", true)
            .maybeSingle<{ organization_id: string }>();
        if (member?.organization_id) {
            return member.organization_id;
        }
    }

    const { data: member } = await admin
        .from("organization_members")
        .select("organization_id")
        .eq("profile_id", profileId)
        .eq("is_active", true)
        .order("joined_at", { ascending: true })
        .limit(1)
        .maybeSingle<{ organization_id: string }>();

    return member?.organization_id || null;
}

export function createTokenSet(user: TokenUser, sessionId: string, organizationId: string | null = null) {
    const nowSeconds = Math.floor(Date.now() / 1000);
    const baseClaims = {
        iss: cliAuthIssuer,
        aud: "nap-cli",
        sub: user.id,
        email: user.email || undefined,
        organization_id: organizationId || undefined,
        chatgpt_account_id: organizationId || user.id,
        scope: CLI_HOSTED_TOOL_SCOPES,
        iat: nowSeconds,
        exp: nowSeconds + ACCESS_TOKEN_TTL_SECONDS,
        jti: randomSecret(16),
        "https://api.openai.com/auth": {
            chatgpt_account_id: organizationId || user.id,
            chatgpt_user_id: user.id,
            chatgpt_plan_type: organizationId ? "enterprise" : "free",
            chatgpt_account_is_fedramp: false,
        },
        nap: {
            profile_id: user.id,
            cli_session_id: sessionId,
            organization_id: organizationId || undefined,
        },
    };

    return {
        token_type: "Bearer",
        expires_in: ACCESS_TOKEN_TTL_SECONDS,
        id_token: signJwt({ ...baseClaims, typ: "id" }),
        access_token: signJwt({ ...baseClaims, typ: "access" }),
    };
}

export function isCliRefreshSessionExpired(expiresAt: string | null, now = Date.now()) {
    return expiresAt !== null && new Date(expiresAt).getTime() <= now;
}

export function verifyPkce(expectedChallenge: string, verifier: string) {
    if (!verifier) return false;
    const actual = base64Url(crypto.createHash("sha256").update(verifier).digest());
    return safeEqual(actual, expectedChallenge);
}

function signJwt(payload: Record<string, unknown>) {
    const secret = process.env.CLI_AUTH_JWT_SECRET;
    if (!secret || Buffer.byteLength(secret) < 32) {
        throw new CliOAuthError(500, "server_error", "CLI_AUTH_JWT_SECRET must be set to at least 32 bytes.");
    }

    const header = base64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
    const body = base64Url(JSON.stringify(payload));
    const signature = base64Url(crypto.createHmac("sha256", secret).update(`${header}.${body}`).digest());
    return `${header}.${body}.${signature}`;
}

function hashSecret(secret: string) {
    return crypto.createHash("sha256").update(secret).digest("hex");
}

function randomSecret(byteLength: number) {
    return base64Url(crypto.randomBytes(byteLength));
}

function base64Url(input: string | Buffer) {
    return Buffer.from(input)
        .toString("base64")
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/g, "");
}

function safeEqual(left: string, right: string) {
    const leftBuffer = Buffer.from(left);
    const rightBuffer = Buffer.from(right);
    return leftBuffer.length === rightBuffer.length && crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

function readString(value: unknown) {
    return typeof value === "string" ? value : null;
}

function isMissingCliAuthSchema(error: unknown) {
    if (!error || typeof error !== "object") return false;
    const record = error as { code?: string; message?: string; details?: string; hint?: string };
    const text = [record.message, record.details, record.hint].filter(Boolean).join(" ");
    return (
        record.code === "42P01" ||
        record.code === "42703" ||
        record.code === "PGRST205" ||
        record.code === "PGRST204" ||
        /cli_oauth_codes|cli_sessions|refresh_token_hash|schema cache|does not exist/i.test(text)
    );
}
