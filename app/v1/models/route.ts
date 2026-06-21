import { authenticateProxyRequest, proxyAuthErrorResponse } from "@/lib/proxy/auth";
import { buildModelsEtag, buildModelsResponse } from "@/lib/proxy/models";
import { getOpenRouterModelRegistry } from "@/lib/proxy/openrouter-models";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
    try {
        await authenticateProxyRequest(request);

        const etag = buildModelsEtag();
        if (request.headers.get("if-none-match") === etag) {
            return new Response(null, {
                status: 304,
                headers: modelHeaders(etag),
            });
        }

        const registry = await getOpenRouterModelRegistry();
        return Response.json(buildModelsResponse(registry), {
            headers: modelHeaders(etag),
        });
    } catch (error) {
        return proxyAuthErrorResponse(error);
    }
}

function modelHeaders(etag: string) {
    return {
        "Cache-Control": "private, max-age=300",
        ETag: etag,
        "X-Models-ETag": etag,
    };
}
