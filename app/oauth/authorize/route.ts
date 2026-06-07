import { appendCliParams, jsonOAuthError, readCliAuthorizeParams } from "@/lib/auth/cli-oauth";
import { authLoginUrl } from "@/lib/auth-domain";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
    try {
        const params = readCliAuthorizeParams(request.nextUrl.searchParams);
        const loginUrl = new URL(authLoginUrl());
        appendCliParams(loginUrl, params);
        return NextResponse.redirect(loginUrl);
    } catch (error) {
        return jsonOAuthError(error);
    }
}
