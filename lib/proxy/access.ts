import { ProxyAuthError, type ProxyAuthContext } from "@/lib/proxy/auth";
import { hasProxyQuota } from "@/lib/proxy/usage";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type SupabaseAdmin = ReturnType<typeof createSupabaseAdminClient>;

export async function assertHostedProxyAccess(
    admin: SupabaseAdmin,
    context: ProxyAuthContext
) {
    const quota = await hasProxyQuota(admin, context.profileId, context.cliSessionId);
    if (quota.allowed) return quota;

    const reason = quota.reason || "quota_lookup_failed";
    throw new ProxyAuthError(statusForProxyAccessReason(reason), reason, messageForProxyAccessReason(reason));
}

export function statusForProxyAccessReason(reason: string) {
    if (reason === "access_schema_missing" || reason.endsWith("_lookup_failed") || reason === "quota_lookup_failed") {
        return 500;
    }
    return reason === "access_required"
        || reason === "quota_exhausted"
        || reason === "seat_limit_exceeded"
        || reason === "pricing_not_configured"
        ? 402
        : 403;
}

export function messageForProxyAccessReason(reason: string) {
    switch (reason) {
        case "session_lookup_failed":
            return "Could not verify your Nap CLI session.";
        case "access_schema_missing":
            return "Nap hosted access is not fully deployed.";
        case "access_required":
            return "Nap hosted access is not active for this account.";
        case "membership_lookup_failed":
            return "Could not verify your Nap organization membership.";
        case "membership_required":
            return "Your Nap organization membership is not approved for hosted tools.";
        case "organization_lookup_failed":
            return "Could not verify your Nap organization balance.";
        case "access_lookup_failed":
            return "Could not verify your Nap hosted access grant.";
        case "seat_limit_exceeded":
            return "Your Nap organization has used all seats.";
        case "quota_exhausted":
            return "Your Nap usage balance is exhausted.";
        case "pricing_not_configured":
            return "Nap usage pricing is not configured for this model.";
        case "session_revoked":
            return "Nap CLI session was revoked.";
        default:
            return "Could not verify Nap hosted tool access.";
    }
}
