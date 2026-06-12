import assert from "node:assert/strict";
import test from "node:test";
import {
    certifiedPluginNames,
    isPluginCertified,
    pluginCertification,
    pluginCertifications,
} from "../lib/marketplace/certification";

test("every included plugin has a certification record", () => {
    assert.equal(pluginCertifications().length, 35);
    assert.equal(pluginCertification("github")?.integrationType, "hosted_connector");
    assert.equal(pluginCertification("cloudflare")?.integrationType, "official_mcp");
    assert.equal(pluginCertification("codex-security")?.integrationType, "local_skills");
});

test("uncertified connectors fail closed", () => {
    assert.equal(isPluginCertified("github"), false);
    assert.equal(isPluginCertified("alpaca"), false);
    assert.deepEqual(certifiedPluginNames(), []);
});
