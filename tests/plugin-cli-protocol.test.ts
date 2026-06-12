import assert from "node:assert/strict";
import test from "node:test";
import { parseCliPluginOperation } from "../lib/marketplace/cli-protocol";
import { ProxyAuthError } from "../lib/proxy/auth";

test("CLI plugin protocol parses catalog reads", () => {
    assert.deepEqual(parseCliPluginOperation("GET", ["ps/plugins", "list"]), { kind: "list" });
    assert.deepEqual(parseCliPluginOperation("GET", ["ps", "plugins", "installed"]), { kind: "installed" });
    assert.deepEqual(parseCliPluginOperation("GET", ["ps", "plugins", "github"]), {
        kind: "detail",
        plugin: "github",
    });
    assert.deepEqual(parseCliPluginOperation("GET", ["ps", "plugins", "github", "skills", "review"]), {
        kind: "skill",
        plugin: "github",
        skill: "review",
    });
});

test("CLI plugin protocol parses installation mutations", () => {
    assert.deepEqual(parseCliPluginOperation("POST", ["ps", "plugins", "github", "install"]), {
        kind: "install",
        plugin: "github",
    });
    assert.deepEqual(parseCliPluginOperation("POST", ["plugins", "github", "uninstall"]), {
        kind: "uninstall",
        plugin: "github",
    });
});

test("CLI plugin protocol rejects unsupported and unsafe routes", () => {
    for (const path of [
        ["ps", "plugins", "github", "delete"],
        ["ps", "plugins", "../github"],
        ["public", "plugins", "workspace", "upload-url"],
    ]) {
        assert.throws(
            () => parseCliPluginOperation("POST", path),
            (error) => error instanceof ProxyAuthError && error.code === "plugin_route_unavailable"
        );
    }
});
