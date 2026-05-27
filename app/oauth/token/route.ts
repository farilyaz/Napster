import {
    exchangeAuthorizationCode,
    jsonOAuthError,
    parseTokenRequest,
    refreshCliTokenSession,
} from "@/lib/auth/cli-oauth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
    try {
        const body = await readRequestBody(request);
        const parsed = parseTokenRequest(body);
        const admin = createSupabaseAdminClient();

        if (parsed.grantType === "authorization_code") {
            const tokenSet = await exchangeAuthorizationCode(admin, {
                code: parsed.code,
                redirectUri: parsed.redirectUri,
                clientId: parsed.clientId,
                codeVerifier: parsed.codeVerifier,
            });
            return Response.json(tokenSet, { headers: noStoreHeaders() });
        }

        if (parsed.grantType === "refresh_token") {
            const tokenSet = await refreshCliTokenSession(admin, parsed.refreshToken, parsed.clientId);
            return Response.json(tokenSet, { headers: noStoreHeaders() });
        }

        return Response.json(
            {
                error: "unsupported_grant_type",
                error_description: "Nap CLI auth supports authorization_code and refresh_token grants.",
            },
            { status: 400, headers: noStoreHeaders() }
        );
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
