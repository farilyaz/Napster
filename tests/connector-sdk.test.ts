import assert from "node:assert/strict";
import test from "node:test";

import {
    connectorAdapter,
    ConnectorSdkError,
    providerHttpError,
    registerConnectorAdapter,
    withConnectorRetry,
} from "../lib/connectors/sdk";

test("connector SDK registers only explicit provider adapters", async () => {
    registerConnectorAdapter({ key: "github.create_issue", execute: async (input) => input });
    const result = await connectorAdapter("github.create_issue").execute({ title: "Bug" }, context());
    assert.deepEqual(result, { title: "Bug" });
    assert.throws(
        () => connectorAdapter("unknown.tool"),
        (error) => error instanceof ConnectorSdkError && error.code === "adapter_unavailable"
    );
});

test("connector SDK retries only normalized retryable failures", async () => {
    let attempts = 0;
    const result = await withConnectorRetry(async () => {
        attempts += 1;
        if (attempts < 3) throw providerHttpError(503);
        return "ok";
    }, { attempts: 3, baseDelayMs: 1 });
    assert.equal(result, "ok");
    assert.equal(attempts, 3);
});

test("connector SDK marks authorization failures as non-retryable", () => {
    const error = providerHttpError(401);
    assert.equal(error.code, "provider_authorization_failed");
    assert.equal(error.retryable, false);
});

function context() {
    return {
        connectorKey: "nap_connector_0123456789abcdef",
        connectorAccountId: "account-1",
        providerAccountId: "provider-1",
        accessToken: "secret",
        grantedScopes: [],
        requestId: "request-1",
        idempotencyKey: "idempotency-1",
        confirmed: true,
    };
}
