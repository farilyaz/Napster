import assert from "node:assert/strict";
import crypto from "node:crypto";
import test from "node:test";
import {
    CLI_CLIENT_ID,
    CLI_HOSTED_TOOL_SCOPES,
    CliOAuthError,
    buildCliCallbackUrl,
    createTokenSet,
    jsonOAuthError,
    readCliAuthorizeParams,
    isCliRefreshSessionExpired,
    verifyPkce,
} from "../lib/auth/cli-oauth";

function challengeFor(verifier: string) {
    return crypto
        .createHash("sha256")
        .update(verifier)
        .digest("base64")
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/g, "");
}

function jwtPayload(token: string) {
    const payload = token.split(".")[1];
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Record<string, unknown>;
}

test("accepts a valid Nap CLI authorize request", () => {
    const params = new URLSearchParams({
        response_type: "code",
        client_id: CLI_CLIENT_ID,
        redirect_uri: "http://localhost:1455/auth/callback",
        code_challenge: "challenge",
        code_challenge_method: "S256",
        state: "state",
        scope: "openid profile email offline_access",
    });

    assert.deepEqual(readCliAuthorizeParams(params), {
        clientId: CLI_CLIENT_ID,
        redirectUri: "http://localhost:1455/auth/callback",
        codeChallenge: "challenge",
        codeChallengeMethod: "S256",
        state: "state",
        scope: "openid profile email offline_access",
    });
});

test("builds localhost CLI callback URL from approval code", () => {
    const url = new URL(buildCliCallbackUrl(
        "http://localhost:1455/auth/callback",
        "issued-code",
        "state-123"
    ));

    assert.equal(url.origin, "http://localhost:1455");
    assert.equal(url.pathname, "/auth/callback");
    assert.equal(url.searchParams.get("code"), "issued-code");
    assert.equal(url.searchParams.get("state"), "state-123");
});

test("accepts explicit loopback CLI redirect URI", () => {
    const params = new URLSearchParams({
        response_type: "code",
        client_id: CLI_CLIENT_ID,
        redirect_uri: "http://127.0.0.1:1455/auth/callback",
        code_challenge: "challenge",
        code_challenge_method: "S256",
    });

    assert.equal(
        readCliAuthorizeParams(params).redirectUri,
        "http://127.0.0.1:1455/auth/callback"
    );
});

test("rejects unsafe redirect URIs", () => {
    const params = new URLSearchParams({
        response_type: "code",
        client_id: CLI_CLIENT_ID,
        redirect_uri: "https://evil.example/callback",
        code_challenge: "challenge",
        code_challenge_method: "S256",
    });

    assert.throws(() => readCliAuthorizeParams(params), /Unsupported Nap CLI redirect URI/);
});

test("verifies S256 PKCE challenge", () => {
    const verifier = "a".repeat(64);
    assert.equal(verifyPkce(challengeFor(verifier), verifier), true);
    assert.equal(verifyPkce(challengeFor(verifier), `${verifier}x`), false);
});

test("creates CLI-compatible JWT claims", () => {
    process.env.CLI_AUTH_JWT_SECRET = "x".repeat(32);

    const tokenSet = createTokenSet({ id: "profile-1", email: "user@example.com" }, "session-1");
    const idPayload = jwtPayload(tokenSet.id_token);
    const authClaims = idPayload["https://api.openai.com/auth"] as Record<string, unknown>;
    const napClaims = idPayload.nap as Record<string, unknown>;

    assert.equal(idPayload.iss, "https://www.nap-code.com");
    assert.equal(idPayload.aud, "nap-cli");
    assert.equal(idPayload.sub, "profile-1");
    assert.equal(idPayload.email, "user@example.com");
    assert.equal(authClaims.chatgpt_account_id, "profile-1");
    assert.equal(authClaims.chatgpt_user_id, "profile-1");
    assert.equal(napClaims.profile_id, "profile-1");
    assert.equal(napClaims.cli_session_id, "session-1");
    assert.deepEqual(idPayload.scope, CLI_HOSTED_TOOL_SCOPES);
    assert.equal(CLI_HOSTED_TOOL_SCOPES.includes("hosted-tools:mcp.apps"), true);
    assert.equal(CLI_HOSTED_TOOL_SCOPES.includes("hosted-tools:plugins.read"), true);
});

test("maps deployment configuration errors to safe JSON", async () => {
    const response = jsonOAuthError(new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY."));
    const body = await response.json() as { error_description: string };

    assert.equal(response.status, 500);
    assert.equal(body.error_description, "Nap CLI auth is not configured on this deployment.");
});

test("maps explicit CLI OAuth errors to JSON", async () => {
    const response = jsonOAuthError(new CliOAuthError(400, "invalid_grant", "The login code expired."));
    const body = await response.json() as { error: string; error_description: string };

    assert.equal(response.status, 400);
    assert.equal(body.error, "invalid_grant");
    assert.equal(body.error_description, "The login code expired.");
});

test("treats null CLI refresh expiry as rolling until revoked", () => {
    const now = Date.parse("2026-05-27T12:00:00.000Z");

    assert.equal(isCliRefreshSessionExpired(null, now), false);
    assert.equal(isCliRefreshSessionExpired("2026-05-27T12:05:00.000Z", now), false);
    assert.equal(isCliRefreshSessionExpired("2026-05-27T12:00:00.000Z", now), true);
    assert.equal(isCliRefreshSessionExpired("2026-05-27T11:59:59.999Z", now), true);
});
