import assert from "node:assert/strict";
import test from "node:test";
import {
    MarketplaceScopeError,
    assertIncludedPlugin,
    excludedPluginScopeEntries,
    hostedConnectorScopeEntries,
    includedPluginScopeEntries,
    isIncludedPlugin,
    localSkillScopeEntries,
    marketplaceScope,
} from "../lib/marketplace/scope";

test("marketplace scope preserves the Nap 29 and hidden 144 split", () => {
    assert.equal(marketplaceScope().plugins.length, 173);
    assert.equal(includedPluginScopeEntries().length, 29);
    assert.equal(excludedPluginScopeEntries().length, 144);
});

test("marketplace scope separates eight hosted connectors and twenty one local plugins", () => {
    assert.equal(hostedConnectorScopeEntries().length, 8);
    assert.equal(localSkillScopeEntries().length, 21);
    assert.equal(hostedConnectorScopeEntries().some((entry) => entry.plugin === "github"), true);
    assert.equal(localSkillScopeEntries().some((entry) => entry.plugin === "superpowers"), true);
});

test("marketplace scope includes development integrations", () => {
    assert.equal(isIncludedPlugin("github"), true);
    assert.equal(isIncludedPlugin("figma"), true);
    assert.equal(isIncludedPlugin("stripe"), false);
    assert.equal(isIncludedPlugin("build-web-apps"), true);
    assert.equal(isIncludedPlugin("zotero"), true);
});

test("marketplace scope hides unrelated integrations as not found", () => {
    assert.equal(isIncludedPlugin("alpaca"), false);
    assert.equal(isIncludedPlugin("weatherpromise"), false);
    assert.equal(isIncludedPlugin("asana"), false);
    assert.equal(isIncludedPlugin("airtable"), false);
    assert.equal(isIncludedPlugin("atlassian-rovo"), false);
    assert.throws(
        () => assertIncludedPlugin("alpaca"),
        (error) => error instanceof MarketplaceScopeError && error.status === 404
    );
});
