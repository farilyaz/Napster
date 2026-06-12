import assert from "node:assert/strict";
import test from "node:test";
import { handleNapAppsMcpRequest } from "../lib/mcp/apps";

test("Nap Apps MCP initializes with Nap server identity", () => {
    const response = handleNapAppsMcpRequest({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: { protocolVersion: "2025-06-18" },
    });

    assert.equal(response?.jsonrpc, "2.0");
    assert.equal(response?.id, 1);
    assert.deepEqual((response?.result as { serverInfo: unknown }).serverInfo, {
        name: "nap_apps",
        title: "Nap Apps",
        version: "1.0.0",
    });
});

test("Nap Apps MCP tool listing fails closed before certification", () => {
    const response = handleNapAppsMcpRequest({
        jsonrpc: "2.0",
        id: "tools",
        method: "tools/list",
    });
    assert.deepEqual(response?.result, { tools: [] });
});

test("Nap Apps MCP accepts notifications without a response", () => {
    assert.equal(
        handleNapAppsMcpRequest({
            jsonrpc: "2.0",
            method: "notifications/initialized",
        }),
        null
    );
});

test("Nap Apps MCP rejects unsupported methods", () => {
    const response = handleNapAppsMcpRequest({
        jsonrpc: "2.0",
        id: 9,
        method: "resources/list",
    });
    assert.equal(response?.error?.code, -32601);
});
