import assert from "node:assert/strict";
import test from "node:test";
import {
    parseGrantedScopes,
    parseProviderTokenResponse,
    ProviderResponseError,
} from "../lib/connectors/provider-responses";

test("Slack token responses fail closed when ok is false", () => {
    assert.throws(
        () => parseProviderTokenResponse("slack", { ok: false, error: "invalid_code" }),
        ProviderResponseError
    );
});

test("refresh token rotation preserves the previous token when omitted", () => {
    assert.deepEqual(
        parseProviderTokenResponse("google-drive", { access_token: "next", expires_in: "3600" }, "refresh"),
        { access_token: "next", refresh_token: "refresh", expires_in: 3600 }
    );
});

test("Linear granted scopes accept provider comma delimiters", () => {
    assert.deepEqual(
        parseGrantedScopes("linear", "read,write,issues:create", []),
        ["issues:create", "read", "write"]
    );
});
