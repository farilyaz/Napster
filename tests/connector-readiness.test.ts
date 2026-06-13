import assert from "node:assert/strict";
import test from "node:test";
import { connectorReadiness } from "../lib/connectors/readiness";

test("connector readiness reports all hosted providers without secrets", () => {
    const readiness = connectorReadiness();
    assert.equal(readiness.length, 9);
    assert.equal(readiness.every((entry) => entry.adaptersRegistered), true);
    assert.equal(readiness.every((entry) => entry.toolCount === 2), true);
    assert.equal(JSON.stringify(readiness).includes("CLIENT_SECRET"), false);
});
