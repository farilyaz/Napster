import assert from "node:assert/strict";
import test from "node:test";

import { normalizeInventory } from "../lib/mcp/inventory";

test("MCP inventory namespaces tools and preserves safety annotations", () => {
    const tools = normalizeInventory([{
        id: "account-1",
        granted_scopes: ["issues:write"],
        connector_definitions: {
            connector_key: "nap_connector_0123456789abcdef",
            plugin_catalog: {
                display_name: "GitHub",
                description: "GitHub development workflows",
            },
            connector_tools: [{
                tool_name: "create_issue",
                adapter_key: "github.create_issue",
                title: "Create issue",
                description: "Create a provider issue.",
                input_schema: { type: "object", properties: { title: { type: "string" } } },
                output_schema: null,
                read_only: false,
                destructive: false,
                idempotent: false,
                externally_visible: true,
                requires_confirmation: true,
            }],
        },
    }]);

    assert.equal(tools[0]?.name, "nap_connector_0123456789abcdef__create_issue");
    assert.deepEqual(tools[0]?.annotations, {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true,
    });
    assert.equal(tools[0]?._meta["nap/requiresConfirmation"], true);
    assert.deepEqual(tools[0]?._meta["nap/scopes"], ["issues:write"]);
    assert.equal(tools[0]?._meta.connector_name, "GitHub");
});

test("MCP inventory sorts tools for stable discovery", () => {
    const connector = {
        connector_key: "nap_connector_0123456789abcdef",
        plugin_catalog: {
            display_name: "GitHub",
            description: "GitHub development workflows",
        },
        connector_tools: [tool("z_tool"), tool("a_tool")],
    };
    const tools = normalizeInventory([{ id: "account-1", granted_scopes: [], connector_definitions: connector }]);
    assert.deepEqual(tools.map((entry) => entry.name), [
        "nap_connector_0123456789abcdef__a_tool",
        "nap_connector_0123456789abcdef__z_tool",
    ]);
});

function tool(tool_name: string) {
    return {
        tool_name,
        title: tool_name,
        adapter_key: "github.create_issue",
        description: tool_name,
        input_schema: { type: "object" },
        output_schema: null,
        read_only: true,
        destructive: false,
        idempotent: true,
        externally_visible: false,
        requires_confirmation: false,
    };
}
