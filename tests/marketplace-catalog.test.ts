import assert from "node:assert/strict";
import test from "node:test";
import {
    listCertifiedMarketplacePlugins,
    readCertifiedMarketplacePlugin,
    UncertifiedPluginError,
} from "../lib/marketplace/catalog";
import { MarketplaceScopeError } from "../lib/marketplace/scope";

test("catalog excludes all pending certification records", () => {
    assert.deepEqual(listCertifiedMarketplacePlugins(), []);
    assert.throws(
        () => readCertifiedMarketplacePlugin("asana"),
        (error) => error instanceof MarketplaceScopeError && error.status === 404
    );
});

test("catalog does not reveal excluded plugin names", () => {
    assert.throws(
        () => readCertifiedMarketplacePlugin("alpaca"),
        (error) => error instanceof MarketplaceScopeError && error.status === 404
    );
});

test("catalog fails closed for included but uncertified plugins", () => {
    assert.throws(
        () => readCertifiedMarketplacePlugin("github"),
        (error) => error instanceof UncertifiedPluginError && error.status === 404
    );
});
