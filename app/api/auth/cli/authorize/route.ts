import {
    buildCliCallbackUrl,
    createCliAuthorizationCode,
    jsonOAuthError,
    readCliAuthorizeParams,
} from "@/lib/auth/cli-oauth";
import { createSupabaseAdminClient, createSupabaseAuthClient } from "@/lib/supabase/admin";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
    try {
        const accessToken = getBearerToken(request);
        if (!accessToken) {
            return Response.json({ error: "Login required before CLI authorization." }, { status: 401 });
        }

        const body = await request.json() as Record<string, unknown>;
        const params = readCliAuthorizeParams(new URLSearchParams(readParamEntries(body)));
        const authClient = createSupabaseAuthClient(accessToken);
        const { data, error } = await authClient.auth.getUser(accessToken);

        if (error || !data.user) {
            return Response.json({ error: "Invalid or expired login." }, { status: 401 });
        }

        const admin = createSupabaseAdminClient();
        const code = await createCliAuthorizationCode(admin, data.user, params);
        const redirectUrl = buildCliCallbackUrl(params.redirectUri, code, params.state);

        return Response.json({ redirectUrl }, {
            headers: {
                "Cache-Control": "no-store",
                Pragma: "no-cache",
            },
        });
    } catch (error) {
        return jsonOAuthError(error);
    }
}

function getBearerToken(request: NextRequest) {
    const header = request.headers.get("authorization") || "";
    const [scheme, token] = header.split(" ");
    return scheme?.toLowerCase() === "bearer" ? token : null;
}

function readParamEntries(body: Record<string, unknown>) {
    return Object.entries(body)
        .filter((entry): entry is [string, string] => typeof entry[1] === "string")
        .map(([key, value]) => [key, value]);
}
