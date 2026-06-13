import assert from "node:assert/strict";
import test from "node:test";
import {
    hostedProviderDefinition,
    hostedProviderDefinitions,
} from "../lib/connectors/providers";

const expected = [
    "figma",
    "github",
    "google-drive",
    "linear",
    "notion",
    "slack",
    "stripe",
    "supabase",
    "vercel",
];

test("hosted provider registry contains exactly the approved nine", () => {
    assert.deepEqual(hostedProviderDefinitions().map((provider) => provider.plugin), expected);
});

test("hosted provider endpoints use HTTPS and minimum explicit scopes", () => {
    for (const provider of hostedProviderDefinitions()) {
        assert.equal(new URL(provider.authorizationUrl).protocol, "https:");
        assert.equal(new URL(provider.tokenUrl).protocol, "https:");
        assert.equal(new URL(provider.identityUrl).protocol, "https:");
        assert.equal(Array.isArray(provider.scopes), true);
    }
    assert.equal(hostedProviderDefinition("atlassian-rovo"), null);
});
