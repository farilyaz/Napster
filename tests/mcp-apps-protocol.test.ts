import assert from "node:assert/strict";
import test from "node:test";
import { handleNapAppsMcpRequest } from "../lib/mcp/apps";

test("Nap Apps MCP initializes with Nap server identity", async () => {
    const response = await handleNapAppsMcpRequest({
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

test("Nap Apps MCP tool listing fails closed before certification", async () => {
    const response = await handleNapAppsMcpRequest({
        jsonrpc: "2.0",
        id: "tools",
        method: "tools/list",
    });
    assert.deepEqual(response?.result, { tools: [] });
});

test("Nap Apps MCP accepts notifications without a response", async () => {
    assert.equal(
        await handleNapAppsMcpRequest({
            jsonrpc: "2.0",
            method: "notifications/initialized",
        }),
        null
    );
});

test("Nap Apps MCP rejects unsupported methods", async () => {
    const response = await handleNapAppsMcpRequest({
        jsonrpc: "2.0",
        id: 9,
        method: "resources/list",
    });
    assert.equal(response?.error?.code, -32601);
});

test("Nap Apps MCP executes registered tool calls", async () => {
    const response = await handleNapAppsMcpRequest({
        jsonrpc: "2.0",
        id: 10,
        method: "tools/call",
        params: { name: "nap_connector_example__list_items", arguments: { limit: 5 } },
    }, [], async (name, input) => ({ name, input }));

    assert.deepEqual(response?.result, {
        content: [{
            type: "text",
            text: JSON.stringify({ name: "nap_connector_example__list_items", input: { limit: 5 } }),
        }],
        structuredContent: { name: "nap_connector_example__list_items", input: { limit: 5 } },
        isError: false,
    });
});
