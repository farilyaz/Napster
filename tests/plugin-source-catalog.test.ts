import assert from "node:assert/strict";
import test from "node:test";
import { sourceCatalogPlugin, sourceCatalogPlugins, validateSourceCatalog } from "../lib/marketplace/source-catalog";

test("source catalog exactly matches the approved scope", () => {
    assert.doesNotThrow(validateSourceCatalog);
    assert.equal(sourceCatalogPlugins().length, 30);
});

test("source catalog contains only Nap connector identifiers", () => {
    const connectorIds = sourceCatalogPlugins().flatMap((plugin) => plugin.connectorIds);

    assert.equal(connectorIds.length > 0, true);
    assert.equal(connectorIds.every((id) => id.startsWith("nap_connector_")), true);
});

test("source catalog strips upstream product routes and branding", () => {
    const serialized = JSON.stringify(sourceCatalogPlugins());

    assert.equal(serialized.includes("chatgpt.com"), false);
    assert.equal(serialized.includes("asdk_app_"), false);
    assert.equal(serialized.includes('"connector_'), false);
    assert.equal(serialized.includes("ChatGPT"), false);
    assert.equal(serialized.includes("Codex"), false);
});

test("source catalog exposes provider metadata for approved plugins", () => {
    const linear = sourceCatalogPlugin("linear");

    assert.equal(linear?.displayName, "Linear");
    assert.equal(linear?.interface.websiteURL, "https://linear.app/");
    assert.equal(sourceCatalogPlugin("alpaca"), null);
});

test("local skill plugins never expose hosted app connectors", () => {
    const localPlugins = sourceCatalogPlugins().filter(
        (plugin) => plugin.integrationType === "local_skills"
    );

    assert.equal(localPlugins.length, 21);
    assert.equal(localPlugins.every((plugin) => plugin.connectorIds.length === 0), true);
    assert.equal(localPlugins.every((plugin) => plugin.surfaces.apps === false), true);
    assert.equal(localPlugins.every((plugin) => plugin.surfaces.mcp === false), true);
});
