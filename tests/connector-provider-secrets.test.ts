import assert from "node:assert/strict";
import test from "node:test";
import {
    loadProviderOAuthSecret,
    ProviderSecretError,
    providerCredentialEnvironment,
} from "../lib/connectors/provider-secrets";

test("provider credentials use an explicit Vercel environment allowlist", () => {
    assert.deepEqual(providerCredentialEnvironment("github"), {
        clientId: "GITHUB_CONNECTOR_CLIENT_ID",
        clientSecret: "GITHUB_CONNECTOR_CLIENT_SECRET",
    });
    assert.equal(providerCredentialEnvironment("atlassian-rovo"), null);
});

test("provider secrets never accept database supplied environment names", () => {
    assert.throws(
        () => loadProviderOAuthSecret("unregistered-provider"),
        (error) => error instanceof ProviderSecretError
    );
});

test("provider secrets load only configured values", () => {
    process.env.GITHUB_CONNECTOR_CLIENT_ID = "client-id";
    process.env.GITHUB_CONNECTOR_CLIENT_SECRET = "client-secret";
    assert.deepEqual(loadProviderOAuthSecret("github"), {
        clientId: "client-id",
        clientSecret: "client-secret",
    });
});
