import { cancelConnectorOAuth, completeConnectorOAuth } from "@/lib/connectors/oauth-callback";
import { proxyAuthErrorResponse, ProxyAuthError } from "@/lib/proxy/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
    try {
        const url = new URL(request.url);
        const providerError = url.searchParams.get("error");
        if (providerError) {
            const state = url.searchParams.get("state") || "";
            if (!state) throw new ProxyAuthError(400, "provider_authorization_denied", "Provider authorization was not completed.");
            const result = await cancelConnectorOAuth(createSupabaseAdminClient(), state);
            const destination = new URL(result.returnUri || "/dashboard", "https://nap-code.com");
            destination.searchParams.set("connector", "denied");
            return NextResponse.redirect(destination, 303);
        }
        const state = url.searchParams.get("state") || "";
        const code = url.searchParams.get("code") || "";
        if (!state || !code || code.length > 4096) {
            throw new ProxyAuthError(400, "invalid_oauth_callback", "Provider authorization callback is invalid.");
        }

        const result = await completeConnectorOAuth(createSupabaseAdminClient(), state, code);
        const destination = new URL(result.returnUri || "/dashboard", "https://nap-code.com");
        destination.searchParams.set("connector", "connected");
        destination.searchParams.set("account", result.connectorAccountId);
        return NextResponse.redirect(destination, 303);
    } catch (error) {
        return proxyAuthErrorResponse(error);
    }
}
