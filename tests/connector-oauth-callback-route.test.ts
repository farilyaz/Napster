import assert from "node:assert/strict";
import test from "node:test";
import { GET as oauthCallbackGet } from "../app/v1/connectors/oauth/callback/route";
import { NextRequest } from "next/server";

test("OAuth callback rejects missing state and code before storage", async () => {
    const response = await oauthCallbackGet(
        new NextRequest("https://nap-code.com/v1/connectors/oauth/callback")
    );
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error.code, "invalid_oauth_callback");
});

test("OAuth callback reports provider denial without exposing provider details", async () => {
    const response = await oauthCallbackGet(
        new NextRequest("https://nap-code.com/v1/connectors/oauth/callback?error=access_denied&error_description=private")
    );
    const body = await response.json();
    const serialized = JSON.stringify(body);

    assert.equal(response.status, 400);
    assert.equal(body.error.code, "provider_authorization_denied");
    assert.equal(serialized.includes("private"), false);
});

test("OAuth callback rejects oversized authorization codes", async () => {
    const code = "a".repeat(4097);
    const response = await oauthCallbackGet(
        new NextRequest(`https://nap-code.com/v1/connectors/oauth/callback?state=state&code=${code}`)
    );
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error.code, "invalid_oauth_callback");
});
