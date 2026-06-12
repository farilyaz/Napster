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

export function handleNapAppsMcpRequest(
    request: McpJsonRpcRequest,
    tools: unknown[] = []
): McpJsonRpcResponse | null {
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
        default:
            return errorResponse(id, -32601, "Method not found");
    }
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
