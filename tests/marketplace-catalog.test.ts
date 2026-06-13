import assert from "node:assert/strict";
import test from "node:test";
import {
    listCertifiedMarketplacePlugins,
    listMarketplacePlugins,
    readCertifiedMarketplacePlugin,
    readMarketplacePlugin,
    UncertifiedPluginError,
} from "../lib/marketplace/catalog";
import { MarketplaceScopeError } from "../lib/marketplace/scope";

test("catalog exposes certified local skills and excludes pending hosted connectors", () => {
    const plugins = listCertifiedMarketplacePlugins();
    assert.equal(plugins.length, 21);
    assert.equal(plugins.every((plugin) => plugin.integrationType === "local_skills"), true);
    assert.throws(
        () => readCertifiedMarketplacePlugin("asana"),
        (error) => error instanceof MarketplaceScopeError && error.status === 404
    );
});

test("catalog lists all approved plugins with hosted setup state", () => {
    const plugins = listMarketplacePlugins();
    assert.equal(plugins.length, 30);
    assert.equal(plugins.filter((plugin) => plugin.installable).length, 21);
    assert.equal(plugins.filter((plugin) => plugin.integrationType === "hosted_connector").length, 9);

    const github = readMarketplacePlugin("github");
    assert.equal(github.certificationStatus, "pending_provider_setup");
    assert.equal(github.installable, false);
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
