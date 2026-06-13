import { handleNapAppsMcpRequest, type McpJsonRpcRequest } from "@/lib/mcp/apps";
import { loadNapMcpTools } from "@/lib/mcp/inventory";
import { executeNapMcpTool } from "@/lib/mcp/execution";
import { assertHostedProxyAccess } from "@/lib/proxy/access";
import {
    authenticateProxyRequest,
    proxyAuthErrorResponse,
    ProxyAuthError,
    readBearerToken,
} from "@/lib/proxy/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
    try {
        const { admin, context } = await authenticateMcpRequest(request);
        let message: McpJsonRpcRequest;
        try {
            message = await request.json() as McpJsonRpcRequest;
        } catch {
            return jsonRpcError(null, -32700, "Parse error", 400);
        }

        const tools = message.method === "tools/list"
            ? await loadNapMcpTools(admin, context)
            : [];
        const response = await handleNapAppsMcpRequest(
            message,
            tools,
            (name, input, confirmed) => executeNapMcpTool(admin, context, name, input, confirmed)
        );
        if (!response) return new Response(null, { status: 202 });
        return Response.json(response, {
            headers: {
                "Cache-Control": "no-store",
                "X-Nap-MCP-Server": "nap_apps",
            },
        });
    } catch (error) {
        return proxyAuthErrorResponse(error);
    }
}

export async function GET(request: NextRequest) {
    try {
        await authenticateMcpRequest(request);
        return Response.json(
            { error: { code: "method_not_allowed", message: "SSE sessions are not active." } },
            { status: 405, headers: { Allow: "POST, DELETE" } }
        );
    } catch (error) {
        return proxyAuthErrorResponse(error);
    }
}

export async function DELETE(request: NextRequest) {
    try {
        await authenticateMcpRequest(request);
        return new Response(null, { status: 204 });
    } catch (error) {
        return proxyAuthErrorResponse(error);
    }
}

async function authenticateMcpRequest(request: NextRequest) {
    if (!readBearerToken(request)) {
        throw new ProxyAuthError(401, "missing_authorization", "Login required.");
    }
    const admin = createSupabaseAdminClient();
    const context = await authenticateProxyRequest(request, admin);
    await assertHostedProxyAccess(admin, context);
    return { admin, context };
}

function jsonRpcError(id: string | number | null, code: number, message: string, status: number) {
    return Response.json(
        { jsonrpc: "2.0", id, error: { code, message } },
        { status, headers: { "Cache-Control": "no-store" } }
    );
}
