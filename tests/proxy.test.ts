import assert from "node:assert/strict";
import crypto from "node:crypto";
import test from "node:test";
import { createTokenSet } from "../lib/auth/cli-oauth";
import { authenticateProxyRequest, proxyAuthErrorResponse, ProxyAuthError, verifyCliJwt } from "../lib/proxy/auth";
import { buildModelsResponse } from "../lib/proxy/models";
import { prepareResponsesBody, ProxyRequestError } from "../lib/proxy/responses";

test("hosted proxy exposes exactly the public Nap models", () => {
    const slugs = buildModelsResponse().models.map((model) => model.slug);
    assert.deepEqual(slugs, [
        "gpt-5.5",
        "gpt-5.4-mini",
        "gpt-5.3-codex",
        "claude-opus-4-7",
        "claude-sonnet-4-6",
    ]);
});

test("hosted proxy rewrites Claude profile slugs to configured OpenAI upstreams", () => {
    process.env.NAP_PROXY_UPSTREAM_CLAUDE_OPUS_4_7 = "gpt-5.5";
    const prepared = prepareResponsesBody({
        model: "claude-opus-4-7",
        reasoning: { effort: "high" },
        metadata: { caller: "test" },
        input: "hello",
    });

    assert.equal(prepared.publicModel, "claude-opus-4-7");
    assert.equal(prepared.upstreamModel, "gpt-5.5");
    assert.equal(prepared.reasoningEffort, "high");
    assert.equal(prepared.body.model, "gpt-5.5");
    assert.deepEqual(prepared.body.metadata, {
        caller: "test",
        nap_public_model: "claude-opus-4-7",
        nap_model_profile: "Claude Opus 4.7",
    });
});

test("hosted proxy rejects removed model slugs", () => {
    assert.throws(
        () => prepareResponsesBody({ model: "gpt-5.3-nap", input: "hello" }),
        (error) => error instanceof ProxyRequestError && error.code === "unsupported_model"
    );
});

test("hosted proxy verifies CLI access token and session row", async () => {
    process.env.CLI_AUTH_JWT_SECRET = "x".repeat(32);
    const tokenSet = createTokenSet({ id: "profile-1", email: "user@example.com" }, "session-1");
    const request = new Request("https://api.nap-code.com/v1/models", {
        headers: { authorization: `Bearer ${tokenSet.access_token}` },
    });
    const admin = fakeAdminSession({
        id: "session-1",
        profile_id: "profile-1",
        revoked_at: null,
        refresh_token_expires_at: null,
        status: null,
    });

    const context = await authenticateProxyRequest(request, admin);
    assert.equal(context.profileId, "profile-1");
    assert.equal(context.cliSessionId, "session-1");
    assert.equal(context.email, "user@example.com");
});

test("hosted proxy reports expired CLI access tokens with stable code", () => {
    process.env.CLI_AUTH_JWT_SECRET = "x".repeat(32);
    const token = signJwt({
        iss: "https://www.nap-code.com",
        aud: "nap-cli",
        sub: "profile-1",
        exp: 99,
        typ: "access",
        nap: { profile_id: "profile-1", cli_session_id: "session-1" },
    });

    assert.throws(
        () => verifyCliJwt(token, 100),
        (error) => error instanceof Error && "code" in error && error.code === "token_expired"
    );
});

test("hosted proxy 401 errors include CLI recovery headers", async () => {
    const response = proxyAuthErrorResponse(new ProxyAuthError(401, "token_expired", "Nap CLI token expired."));
    const body = await response.json();

    assert.equal(response.status, 401);
    assert.equal(response.headers.get("x-nap-error-code"), "token_expired");
    assert.equal(response.headers.get("x-openai-authorization-error"), "token_expired");
    assert.equal(body.error.code, "token_expired");
});

function fakeAdminSession(row: Record<string, unknown>) {
    return {
        from(table: string) {
            assert.equal(table, "cli_sessions");
            return {
                select() {
                    return this;
                },
                eq() {
                    return this;
                },
                async maybeSingle() {
                    return { data: row, error: null };
                },
            };
        },
    } as never;
}

function signJwt(payload: Record<string, unknown>) {
    const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
    const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
    const signature = crypto
        .createHmac("sha256", process.env.CLI_AUTH_JWT_SECRET || "")
        .update(`${header}.${body}`)
        .digest("base64url");
    return `${header}.${body}.${signature}`;
}
