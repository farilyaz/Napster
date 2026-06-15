import assert from "node:assert/strict";
import test from "node:test";
import { connectorReadiness } from "../lib/connectors/readiness";

test("connector readiness reports eight hosted providers without secrets", () => {
    const readiness = connectorReadiness();
    assert.equal(readiness.length, 8);
    assert.equal(readiness.every((entry) => entry.adaptersRegistered), true);
    assert.equal(readiness.every((entry) => entry.toolCount >= 1), true);
    assert.equal(readiness.find((entry) => entry.plugin === "supabase")?.writeToolCount, 0);
    assert.equal(JSON.stringify(readiness).includes("CLIENT_SECRET"), false);
});
