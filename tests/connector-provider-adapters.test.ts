import assert from "node:assert/strict";
import test from "node:test";
import { providerRequestHeaders, validateProviderPayload } from "../lib/connectors/provider-adapters";
import { ConnectorSdkError, type ConnectorToolContext } from "../lib/connectors/sdk";

const context: ConnectorToolContext = {
    connectorKey: "nap_connector_test",
    connectorAccountId: "account",
    providerAccountId: "provider-account",
    accessToken: "secret",
    grantedScopes: [],
    requestId: "request",
    idempotencyKey: "idempotency",
    confirmed: true,
};

test("GitHub adapters send the official API media type and version", () => {
    assert.deepEqual(providerRequestHeaders("github", context), {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
    });
});

test("Vercel write requests receive an idempotency key", () => {
    assert.equal(providerRequestHeaders("vercel", context)["Idempotency-Key"], "idempotency");
});

test("Slack and Linear application errors fail closed", () => {
    assert.throws(() => validateProviderPayload("slack", { ok: false, error: "invalid_auth" }), ConnectorSdkError);
    assert.throws(() => validateProviderPayload("linear", { errors: [{ message: "denied" }] }), ConnectorSdkError);
});
