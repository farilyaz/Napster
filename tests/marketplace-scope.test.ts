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

test("marketplace scope preserves the approved 107 and 66 split", () => {
    assert.equal(marketplaceScope().plugins.length, 173);
    assert.equal(includedPluginScopeEntries().length, 107);
    assert.equal(excludedPluginScopeEntries().length, 66);
});

test("marketplace scope includes development integrations", () => {
    assert.equal(isIncludedPlugin("github"), true);
    assert.equal(isIncludedPlugin("figma"), true);
    assert.equal(isIncludedPlugin("stripe"), true);
    assert.equal(isIncludedPlugin("network-solutions"), true);
});

test("marketplace scope hides unrelated integrations as not found", () => {
    assert.equal(isIncludedPlugin("alpaca"), false);
    assert.equal(isIncludedPlugin("weatherpromise"), false);
    assert.throws(
        () => assertIncludedPlugin("alpaca"),
        (error) => error instanceof MarketplaceScopeError && error.status === 404
    );
});
