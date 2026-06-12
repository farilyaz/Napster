import assert from "node:assert/strict";
import test from "node:test";
import {
    MarketplaceScopeError,
    assertIncludedPlugin,
    excludedPluginScopeEntries,
    includedPluginScopeEntries,
    isIncludedPlugin,
    marketplaceScope,
} from "../lib/marketplace/scope";

test("marketplace scope preserves the top 35 and hidden 138 split", () => {
    assert.equal(marketplaceScope().plugins.length, 173);
    assert.equal(includedPluginScopeEntries().length, 35);
    assert.equal(excludedPluginScopeEntries().length, 138);
});

test("marketplace scope includes development integrations", () => {
    assert.equal(isIncludedPlugin("github"), true);
    assert.equal(isIncludedPlugin("figma"), true);
    assert.equal(isIncludedPlugin("stripe"), true);
    assert.equal(isIncludedPlugin("atlassian-rovo"), true);
});

test("marketplace scope hides unrelated integrations as not found", () => {
    assert.equal(isIncludedPlugin("alpaca"), false);
    assert.equal(isIncludedPlugin("weatherpromise"), false);
    assert.equal(isIncludedPlugin("asana"), false);
    assert.equal(isIncludedPlugin("airtable"), false);
    assert.throws(
        () => assertIncludedPlugin("alpaca"),
        (error) => error instanceof MarketplaceScopeError && error.status === 404
    );
});
