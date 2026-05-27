import assert from "node:assert/strict";
import test from "node:test";
import { ProxyAuthError } from "../lib/proxy/auth";
import { messageForProxyAccessReason, statusForProxyAccessReason } from "../lib/proxy/access";
import { configuredUpstream, proxyResponseHeaders, upstreamRequestHeaders, upstreamUrl } from "../lib/proxy/forward";
import { assertAllowedPluginProxyPath } from "../lib/proxy/plugins";
import { POST as mcpAppsPost } from "../app/v1/mcp/apps/route";
import { GET as pluginListGet } from "../app/v1/ps/plugins/[...path]/route";
import { NextRequest } from "next/server";

test("plugin proxy allowlist accepts known catalog routes", () => {
    assert.equal(assertAllowedPluginProxyPath("GET", ["ps/plugins", "list"]), "ps/plugins/list");
    assert.equal(assertAllowedPluginProxyPath("POST", ["ps/plugins", "plugin_123", "install"]), "ps/plugins/plugin_123/install");
    assert.equal(assertAllowedPluginProxyPath("POST", ["plugins", "plugin_123", "uninstall"]), "plugins/plugin_123/uninstall");
});

test("plugin proxy allowlist rejects unknown routes", () => {
    assert.throws(
        () => assertAllowedPluginProxyPath("POST", ["ps/plugins", "plugin_123", "delete"]),
        (error) => error instanceof ProxyAuthError && error.code === "plugin_proxy_unavailable"
    );
});

test("proxy upstream config fails closed", () => {
    const previousUrl = process.env.NAP_TEST_PROXY_UPSTREAM_URL;
    const previousToken = process.env.NAP_TEST_PROXY_UPSTREAM_TOKEN;
    delete process.env.NAP_TEST_PROXY_UPSTREAM_URL;
    delete process.env.NAP_TEST_PROXY_UPSTREAM_TOKEN;
    try {
        assert.throws(
            () => configuredUpstream({
                baseUrlEnv: "NAP_TEST_PROXY_UPSTREAM_URL",
                bearerTokenEnv: "NAP_TEST_PROXY_UPSTREAM_TOKEN",
                unavailableCode: "upstream_unavailable",
                unavailableMessage: "Upstream is unavailable.",
            }),
            (error) => error instanceof ProxyAuthError && error.code === "upstream_unavailable"
        );
    } finally {
        if (previousUrl) process.env.NAP_TEST_PROXY_UPSTREAM_URL = previousUrl;
        if (previousToken) process.env.NAP_TEST_PROXY_UPSTREAM_TOKEN = previousToken;
    }
});

test("proxy upstream config trims trailing slashes", () => {
    const previousUrl = process.env.NAP_TEST_PROXY_UPSTREAM_URL;
    const previousToken = process.env.NAP_TEST_PROXY_UPSTREAM_TOKEN;
    process.env.NAP_TEST_PROXY_UPSTREAM_URL = "https://upstream.example.com/base///";
    process.env.NAP_TEST_PROXY_UPSTREAM_TOKEN = "token";
    try {
        const upstream = configuredUpstream({
            baseUrlEnv: "NAP_TEST_PROXY_UPSTREAM_URL",
            bearerTokenEnv: "NAP_TEST_PROXY_UPSTREAM_TOKEN",
            unavailableCode: "upstream_unavailable",
            unavailableMessage: "Upstream is unavailable.",
        });
        assert.equal(upstreamUrl(upstream.baseUrl, ["ps/plugins", "list"], "?limit=20"), "https://upstream.example.com/base/ps/plugins/list?limit=20");
    } finally {
        if (previousUrl) process.env.NAP_TEST_PROXY_UPSTREAM_URL = previousUrl;
        else delete process.env.NAP_TEST_PROXY_UPSTREAM_URL;
        if (previousToken) process.env.NAP_TEST_PROXY_UPSTREAM_TOKEN = previousToken;
        else delete process.env.NAP_TEST_PROXY_UPSTREAM_TOKEN;
    }
});

test("proxy request headers replace client authorization", () => {
    const request = new Request("https://api.nap-code.com/v1/mcp/apps", {
        headers: {
            Authorization: "Bearer user-token",
            Accept: "text/event-stream",
            "Mcp-Session-Id": "session-1",
        },
    });

    const headers = upstreamRequestHeaders(request, "upstream-token");

    assert.equal(headers.get("authorization"), "Bearer upstream-token");
    assert.equal(headers.get("accept"), "text/event-stream");
    assert.equal(headers.get("mcp-session-id"), "session-1");
});

test("proxy response headers drop hop by hop fields", () => {
    const upstreamHeaders = new Headers({
        Connection: "keep-alive",
        "Content-Type": "application/json",
        "Transfer-Encoding": "chunked",
        "X-Request-Id": "req_123",
    });

    const headers = proxyResponseHeaders(upstreamHeaders, "plugins");

    assert.equal(headers.get("connection"), null);
    assert.equal(headers.get("transfer-encoding"), null);
    assert.equal(headers.get("content-type"), "application/json");
    assert.equal(headers.get("x-request-id"), "req_123");
    assert.equal(headers.get("x-nap-proxy"), "plugins");
});

test("hosted tool access errors keep stable billing codes", () => {
    assert.equal(statusForProxyAccessReason("subscription_required"), 402);
    assert.equal(statusForProxyAccessReason("quota_exhausted"), 402);
    assert.equal(statusForProxyAccessReason("membership_required"), 403);
    assert.equal(
        messageForProxyAccessReason("quota_exhausted"),
        "Your Nap organization usage balance is exhausted."
    );
});

test("MCP apps route rejects missing Nap CLI auth first", async () => {
    const response = await mcpAppsPost(new NextRequest("https://api.nap-code.com/v1/mcp/apps", {
        method: "POST",
    }));
    const body = await response.json();

    assert.equal(response.status, 401);
    assert.equal(body.error.code, "missing_authorization");
});

test("plugin route rejects missing Nap CLI auth first", async () => {
    const response = await pluginListGet(
        new NextRequest("https://api.nap-code.com/v1/ps/plugins/list"),
        { params: Promise.resolve({ path: ["list"] }) }
    );
    const body = await response.json();

    assert.equal(response.status, 401);
    assert.equal(body.error.code, "missing_authorization");
});
