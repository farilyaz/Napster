import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { cliAuthIssuer, legacyCliAuthIssuers } from "@/lib/auth-domain";
import crypto from "crypto";
import type { NextRequest } from "next/server";

const EXPECTED_AUDIENCE = "nap-cli";

type SupabaseAdmin = ReturnType<typeof createSupabaseAdminClient>;

type JwtPayload = {
    iss?: string;
    aud?: string;
    sub?: string;
    email?: string;
    exp?: number;
    typ?: string;
    nap?: {
        profile_id?: string;
        cli_session_id?: string;
        organization_id?: string;
    };
};

type CliSessionRow = {
    id: string;
    profile_id: string;
    organization_id: string | null;
    revoked_at: string | null;
    refresh_token_expires_at: string | null;
    status?: string | null;
};

export type ProxyAuthContext = {
    accessToken: string;
    profileId: string;
    cliSessionId: string;
    organizationId: string | null;
    email: string | null;
};

export class ProxyAuthError extends Error {
    status: number;
    code: string;

    constructor(status: number, code: string, message: string) {
        super(message);
        this.status = status;
        this.code = code;
    }
}

export function proxyAuthErrorResponse(error: unknown) {
    if (error instanceof ProxyAuthError) {
        const errorBody = { error: { code: error.code, message: error.message } };
        return Response.json(
            errorBody,
            {
                status: error.status,
                headers: {
                    "Cache-Control": "no-store",
                    Pragma: "no-cache",
                    "X-Nap-Error-Code": error.code,
                    ...(error.status === 401 ? {
                        "X-OpenAI-Authorization-Error": error.code,
                        "X-Error-JSON": Buffer.from(JSON.stringify(errorBody)).toString("base64"),
                        "WWW-Authenticate": `Bearer error="${bearerErrorCode(error.code)}", error_description="Nap CLI authentication must be refreshed"`,
                    } : {}),
                },
            }
        );
    }

    return Response.json(
        { error: { code: "server_error", message: "Could not authorize Nap CLI request." } },
        {
            status: 500,
            headers: {
                "Cache-Control": "no-store",
                Pragma: "no-cache",
            },
        }
    );
}

function bearerErrorCode(code: string) {
    return code.replace(/[^a-zA-Z0-9_-]/g, "_");
}

export async function authenticateProxyRequest(
    request: NextRequest | Request,
    admin: SupabaseAdmin = createSupabaseAdminClient()
): Promise<ProxyAuthContext> {
    const accessToken = readBearerToken(request);
    if (!accessToken) {
        throw new ProxyAuthError(401, "missing_authorization", "Login required.");
    }

    const payload = verifyCliJwt(accessToken);
    const profileId = payload.nap?.profile_id || payload.sub;
    const cliSessionId = payload.nap?.cli_session_id;
    if (!profileId) {
        throw new ProxyAuthError(401, "invalid_token", "Invalid Nap CLI token.");
    }
    if (!cliSessionId) {
        throw new ProxyAuthError(
            401,
            "session_upgrade_required",
            "Nap CLI session must be refreshed. Run `nap login` again."
        );
    }

    const { data, error } = await admin
        .from("cli_sessions")
        .select("id, profile_id, organization_id, revoked_at, refresh_token_expires_at, status")
        .eq("id", cliSessionId)
        .maybeSingle<CliSessionRow>();

    if (error) {
        throw new ProxyAuthError(500, "session_lookup_failed", "Could not verify Nap CLI session.");
    }
    if (!data || data.profile_id !== profileId) {
        throw new ProxyAuthError(401, "session_not_found", "Nap CLI session is no longer valid.");
    }
    if (data.revoked_at || data.status === "revoked") {
        throw new ProxyAuthError(401, "session_revoked", "Nap CLI session was revoked.");
    }
    if (data.refresh_token_expires_at && new Date(data.refresh_token_expires_at).getTime() <= Date.now()) {
        throw new ProxyAuthError(401, "refresh_token_expired", "Nap CLI session expired.");
    }

    return {
        accessToken,
        profileId,
        cliSessionId,
        organizationId: data.organization_id || payload.nap?.organization_id || null,
        email: payload.email || null,
    };
}

export function readBearerToken(request: Pick<Request, "headers">) {
    const header = request.headers.get("authorization") || "";
    const [scheme, token] = header.split(" ");
    return scheme?.toLowerCase() === "bearer" && token ? token : null;
}

export function verifyCliJwt(token: string, nowSeconds = Math.floor(Date.now() / 1000)): JwtPayload {
    const [encodedHeader, encodedPayload, encodedSignature] = token.split(".");
    if (!encodedHeader || !encodedPayload || !encodedSignature) {
        throw new ProxyAuthError(401, "invalid_token", "Invalid Nap CLI token.");
    }

    const header = parseJwtPart<{ alg?: string; typ?: string }>(encodedHeader);
    if (header.alg !== "HS256") {
        throw new ProxyAuthError(401, "invalid_token", "Invalid Nap CLI token.");
    }

    const secret = process.env.CLI_AUTH_JWT_SECRET;
    if (!secret || Buffer.byteLength(secret) < 32) {
        throw new ProxyAuthError(500, "server_error", "Nap CLI auth is not configured.");
    }

    const expected = crypto
        .createHmac("sha256", secret)
        .update(`${encodedHeader}.${encodedPayload}`)
        .digest("base64url");
    if (!safeEqual(expected, encodedSignature)) {
        throw new ProxyAuthError(401, "invalid_token", "Invalid Nap CLI token.");
    }

    const payload = parseJwtPart<JwtPayload>(encodedPayload);
    if (!isAcceptedIssuer(payload.iss) || payload.aud !== EXPECTED_AUDIENCE || payload.typ !== "access") {
        throw new ProxyAuthError(401, "invalid_token", "Invalid Nap CLI token.");
    }
    if (!payload.exp || payload.exp <= nowSeconds) {
        throw new ProxyAuthError(401, "token_expired", "Nap CLI token expired.");
    }

    return payload;
}

function isAcceptedIssuer(issuer: string | undefined) {
    return Boolean(issuer && [cliAuthIssuer, ...legacyCliAuthIssuers].includes(issuer));
}

function parseJwtPart<T>(value: string): T {
    try {
        return JSON.parse(Buffer.from(value, "base64url").toString("utf8")) as T;
    } catch {
        throw new ProxyAuthError(401, "invalid_token", "Invalid Nap CLI token.");
    }
}

function safeEqual(left: string, right: string) {
    const leftBuffer = Buffer.from(left);
    const rightBuffer = Buffer.from(right);
    return leftBuffer.length === rightBuffer.length && crypto.timingSafeEqual(leftBuffer, rightBuffer);
}
