import assert from "node:assert/strict";
import test from "node:test";
import { credentialNeedsRefresh } from "../lib/connectors/credential-refresh";

test("connector credentials refresh shortly before expiry", () => {
    const now = Date.parse("2026-06-15T00:00:00Z");
    assert.equal(credentialNeedsRefresh("2026-06-15T00:00:30Z", null, now), true);
    assert.equal(credentialNeedsRefresh("2026-06-15T00:10:00Z", null, now), false);
});

test("connector credentials honor proactive refresh time", () => {
    const now = Date.parse("2026-06-15T00:00:00Z");
    assert.equal(credentialNeedsRefresh(null, "2026-06-14T23:59:59Z", now), true);
    assert.equal(credentialNeedsRefresh(null, "2026-06-15T00:05:00Z", now), false);
});

test("non-expiring connector credentials remain usable", () => {
    assert.equal(credentialNeedsRefresh(null, null), false);
});
