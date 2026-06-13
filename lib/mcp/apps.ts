type JsonRpcId = string | number | null;

export type McpJsonRpcRequest = {
    jsonrpc: "2.0";
    id?: JsonRpcId;
    method: string;
    params?: unknown;
};

type McpJsonRpcResponse = {
    jsonrpc: "2.0";
    id: JsonRpcId;
    result?: unknown;
    error?: {
        code: number;
        message: string;
    };
};

const PROTOCOL_VERSION = "2025-06-18";

export async function handleNapAppsMcpRequest(
    request: McpJsonRpcRequest,
    tools: unknown[] = [],
    executeTool?: (name: string, input: Record<string, unknown>, confirmed: boolean) => Promise<unknown>
): Promise<McpJsonRpcResponse | null> {
    if (request.jsonrpc !== "2.0" || typeof request.method !== "string") {
        return errorResponse(request.id ?? null, -32600, "Invalid Request");
    }

    if (request.method.startsWith("notifications/")) {
        return null;
    }

    const id = request.id ?? null;
    switch (request.method) {
        case "initialize":
            return {
                jsonrpc: "2.0",
                id,
                result: {
                    protocolVersion: requestedProtocolVersion(request.params),
                    capabilities: {
                        tools: { listChanged: true },
                    },
                    serverInfo: {
                        name: "nap_apps",
                        title: "Nap Apps",
                        version: "1.0.0",
                    },
                    instructions: "Nap-owned tools from installed and authenticated plugins.",
                },
            };
        case "ping":
            return { jsonrpc: "2.0", id, result: {} };
        case "tools/list":
            return {
                jsonrpc: "2.0",
                id,
                result: {
                    tools,
                },
            };
        case "tools/call": {
            const call = parseToolCall(request.params);
            if (!call) return errorResponse(id, -32602, "Invalid tool call parameters");
            if (!executeTool) return errorResponse(id, -32001, "Tool execution is unavailable");
            try {
                const result = await executeTool(call.name, call.input, call.confirmed);
                return {
                    jsonrpc: "2.0",
                    id,
                    result: {
                        content: [{ type: "text", text: JSON.stringify(result) }],
                        structuredContent: result,
                        isError: false,
                    },
                };
            } catch (error) {
                return errorResponse(
                    id,
                    -32000,
                    error instanceof Error ? error.message : "Connector tool execution failed"
                );
            }
        }
        default:
            return errorResponse(id, -32601, "Method not found");
    }
}

function parseToolCall(params: unknown) {
    if (!params || typeof params !== "object") return null;
    const value = params as { name?: unknown; arguments?: unknown; _meta?: unknown };
    if (typeof value.name !== "string" || !value.name) return null;
    if (value.arguments !== undefined && (!value.arguments || typeof value.arguments !== "object" || Array.isArray(value.arguments))) {
        return null;
    }
    const meta = value._meta && typeof value._meta === "object"
        ? value._meta as Record<string, unknown>
        : {};
    return {
        name: value.name,
        input: (value.arguments || {}) as Record<string, unknown>,
        confirmed: meta["nap/confirmed"] === true,
    };
}

function requestedProtocolVersion(params: unknown) {
    if (params && typeof params === "object" && "protocolVersion" in params) {
        const value = (params as { protocolVersion?: unknown }).protocolVersion;
        if (typeof value === "string" && value.trim()) return value;
    }
    return PROTOCOL_VERSION;
}

function errorResponse(id: JsonRpcId, code: number, message: string): McpJsonRpcResponse {
    return {
        jsonrpc: "2.0",
        id,
        error: { code, message },
    };
}
