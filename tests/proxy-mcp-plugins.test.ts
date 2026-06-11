import assert from "node:assert/strict";
import test from "node:test";
import { ProxyAuthError } from "../lib/proxy/auth";
import { messageForProxyAccessReason, statusForProxyAccessReason } from "../lib/proxy/access";
import { configuredUpstream, proxyResponseHeaders, upstreamRequestHeaders, upstreamUrl } from "../lib/proxy/forward";
import { hostedToolsConfigStatus } from "../lib/proxy/hosted-tools";
import { assertAllowedPluginProxyPath } from "../lib/proxy/plugins";
import { POST as mcpAppsPost } from "../app/v1/mcp/apps/route";
import { GET as hostedToolsHealthGet, hostedReadinessDiagnostics } from "../app/v1/hosted-tools/health/route";
import { GET as pluginListGet } from "../app/v1/ps/plugins/[...path]/route";
import { GET as cliBootstrapGet } from "../app/cli/bootstrap/route";
import { POST as razorpayCreateOrderPost } from "../app/api/razorpay/create-order/route";
import { POST as razorpayVerifyPaymentPost } from "../app/api/razorpay/verify-payment/route";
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

test("hosted tools config status does not expose secrets", () => {
    const previousMcpUrl = process.env.NAP_APPS_MCP_UPSTREAM_URL;
    const previousMcpToken = process.env.NAP_APPS_MCP_UPSTREAM_BEARER_TOKEN;
    const previousPluginUrl = process.env.NAP_PLUGIN_CATALOG_UPSTREAM_URL;
    const previousPluginToken = process.env.NAP_PLUGIN_CATALOG_UPSTREAM_BEARER_TOKEN;
    process.env.NAP_APPS_MCP_UPSTREAM_URL = "https://mcp.example.com";
    process.env.NAP_APPS_MCP_UPSTREAM_BEARER_TOKEN = "secret-mcp-token";
    delete process.env.NAP_PLUGIN_CATALOG_UPSTREAM_URL;
    delete process.env.NAP_PLUGIN_CATALOG_UPSTREAM_BEARER_TOKEN;
    try {
        assert.deepEqual(hostedToolsConfigStatus(), {
            mcpAppsConfigured: true,
            pluginCatalogConfigured: false,
        });
    } finally {
        restoreEnv("NAP_APPS_MCP_UPSTREAM_URL", previousMcpUrl);
        restoreEnv("NAP_APPS_MCP_UPSTREAM_BEARER_TOKEN", previousMcpToken);
        restoreEnv("NAP_PLUGIN_CATALOG_UPSTREAM_URL", previousPluginUrl);
        restoreEnv("NAP_PLUGIN_CATALOG_UPSTREAM_BEARER_TOKEN", previousPluginToken);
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

test("hosted tool access errors keep stable manual access codes", () => {
    assert.equal(statusForProxyAccessReason("access_schema_missing"), 500);
    assert.equal(statusForProxyAccessReason("access_required"), 402);
    assert.equal(statusForProxyAccessReason("quota_exhausted"), 402);
    assert.equal(statusForProxyAccessReason("seat_limit_exceeded"), 402);
    assert.equal(statusForProxyAccessReason("membership_required"), 403);
    assert.equal(
        messageForProxyAccessReason("access_schema_missing"),
        "Nap hosted access is not fully deployed."
    );
    assert.equal(
        messageForProxyAccessReason("quota_exhausted"),
        "Your Nap usage balance is exhausted."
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

test("hosted tools health rejects missing Nap CLI auth", async () => {
    const response = await hostedToolsHealthGet(new NextRequest("https://api.nap-code.com/v1/hosted-tools/health"));
    const body = await response.json();

    assert.equal(response.status, 401);
    assert.equal(body.error.code, "missing_authorization");
});

test("hosted tools readiness reports provider and pricing setup without secrets", async () => {
    const previousOpenAiKey = process.env.OPENAI_API_KEY;
    const previousMiniMaxKey = process.env.MINIMAX_API_KEY;
    process.env.OPENAI_API_KEY = "openai-secret";
    process.env.MINIMAX_API_KEY = "minimax-secret";

    try {
        const readiness = await hostedReadinessDiagnostics(fakePricingAdmin([
            "gpt-5.5",
            "gpt-5.4",
            "gpt-5.4-mini",
            "gpt-5.3-codex",
            "MiniMax-M3",
            "MiniMax-M2.7",
        ]));
        const serialized = JSON.stringify(readiness);

        assert.equal(readiness.providers.openai.configured, true);
        assert.equal(readiness.providers.minimax.configured, true);
        assert.equal(readiness.pricing.configured, true);
        assert.equal(readiness.pricing.rows.length, 6);
        assert.equal(serialized.includes("openai-secret"), false);
        assert.equal(serialized.includes("minimax-secret"), false);
    } finally {
        restoreEnv("OPENAI_API_KEY", previousOpenAiKey);
        restoreEnv("MINIMAX_API_KEY", previousMiniMaxKey);
    }
});

test("CLI bootstrap returns non-secret hosted tool metadata", async () => {
    const response = await cliBootstrapGet();
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.issuer, "https://auth.nap-code.com");
    assert.deepEqual(body.legacyIssuers, ["https://www.nap-code.com"]);
    assert.equal(body.audience, "nap-cli");
    assert.equal(body.hostedToolsHealthEndpoint, "/v1/hosted-tools/health");
    assert.equal(body.hostedToolsScopes.includes("hosted-tools:mcp.apps"), true);
    assert.equal(JSON.stringify(body).includes("secret"), false);
});

test("razorpay checkout routes are disabled", async () => {
    const createResponse = await razorpayCreateOrderPost();
    const verifyResponse = await razorpayVerifyPaymentPost();
    const createBody = await createResponse.json();
    const verifyBody = await verifyResponse.json();

    assert.equal(createResponse.status, 410);
    assert.equal(verifyResponse.status, 410);
    assert.equal(createBody.code, "payments_disabled");
    assert.equal(verifyBody.code, "payments_disabled");
});

function restoreEnv(name: string, value: string | undefined) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
}

function fakePricingAdmin(configuredUpstreams: string[]) {
    return {
        from(table: string) {
            assert.equal(table, "model_pricing");
            const state = { upstreamModel: "" };
            const builder = {
                select() {
                    return builder;
                },
                eq(column: string, value: unknown) {
                    if (column === "upstream_model") {
                        state.upstreamModel = String(value);
                    }
                    return builder;
                },
                in() {
                    return builder;
                },
                order() {
                    return builder;
                },
                limit() {
                    const hasPricing = configuredUpstreams.includes(state.upstreamModel);
                    return Promise.resolve({
                        data: hasPricing
                            ? [{
                                id: `pricing-${state.upstreamModel}`,
                                upstream_model: state.upstreamModel,
                                service_tier: "standard",
                                context_tier: "short",
                                currency: "USD",
                                input_cost_per_million_cents: 1,
                                cached_input_cost_per_million_cents: 1,
                                output_cost_per_million_cents: 1,
                                reasoning_output_cost_per_million_cents: null,
                                retail_multiplier: 1.25,
                            }]
                            : [],
                        error: null,
                    });
                },
            };
            return builder;
        },
    } as never;
}
