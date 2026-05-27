import { CLI_CLIENT_ID, jsonOAuthError, parseRevokeRequest, revokeCliToken } from "@/lib/auth/cli-oauth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
    try {
        const body = await readRequestBody(request);
        const parsed = parseRevokeRequest(body);

        if (parsed.clientId !== CLI_CLIENT_ID) {
            return Response.json({ error: "invalid_client" }, { status: 400 });
        }

        if (parsed.token) {
            await revokeCliToken(createSupabaseAdminClient(), parsed.token);
        }

        return Response.json({}, { headers: noStoreHeaders() });
    } catch (error) {
        return jsonOAuthError(error);
    }
}

async function readRequestBody(request: NextRequest) {
    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
        return (await request.json()) as Record<string, unknown>;
    }

    return new URLSearchParams(await request.text());
}

function noStoreHeaders() {
    return {
        "Cache-Control": "no-store",
        Pragma: "no-cache",
    };
}
