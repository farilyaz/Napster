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
    return reason === "subscription_required" || reason === "quota_exhausted" ? 402 : 403;
}

export function messageForProxyAccessReason(reason: string) {
    switch (reason) {
        case "organization_required":
            return "Select an active Nap organization before using hosted tools.";
        case "membership_required":
            return "Your Nap organization membership is not approved for hosted tools.";
        case "subscription_required":
            return "Your Nap organization needs an active subscription to use hosted tools.";
        case "quota_exhausted":
            return "Your Nap organization usage balance is exhausted.";
        case "session_revoked":
            return "Nap CLI session was revoked.";
        default:
            return "Could not verify Nap hosted tool access.";
    }
}
