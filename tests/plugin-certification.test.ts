import assert from "node:assert/strict";
import test from "node:test";
import {
    certifiedPluginNames,
    isPluginCertified,
    pluginCertification,
    pluginCertifications,
} from "../lib/marketplace/certification";

test("every included plugin has a certification record", () => {
    assert.equal(pluginCertifications().length, 29);
    assert.equal(pluginCertification("github")?.integrationType, "hosted_connector");
    assert.equal(pluginCertification("codex-security")?.integrationType, "local_skills");
    assert.equal(pluginCertification("build-web-apps")?.integrationType, "local_skills");
});

test("uncertified connectors fail closed", () => {
    assert.equal(isPluginCertified("github"), false);
    assert.equal(isPluginCertified("alpaca"), false);
    assert.equal(certifiedPluginNames().length, 21);
});
