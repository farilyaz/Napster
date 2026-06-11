import { CLI_HOSTED_TOOL_SCOPES } from "@/lib/auth/cli-oauth";
import { cliAuthIssuer, legacyCliAuthIssuers } from "@/lib/auth-domain";
import { hostedToolsConfigStatus } from "@/lib/proxy/hosted-tools";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
    return bootstrapResponse();
}

export async function POST() {
    return bootstrapResponse();
}

function bootstrapResponse() {
    return Response.json({
        issuer: cliAuthIssuer,
        legacyIssuers: legacyCliAuthIssuers,
        audience: "nap-cli",
        tokenEndpoint: "/oauth/token",
        authorizeEndpoint: "/oauth/authorize",
        revokeEndpoint: "/oauth/revoke",
        hostedToolsHealthEndpoint: "/v1/hosted-tools/health",
        hostedToolsScopes: CLI_HOSTED_TOOL_SCOPES,
        proxy: hostedToolsConfigStatus(),
    }, {
        headers: {
            "Cache-Control": "no-store",
            Pragma: "no-cache",
        },
    });
}
