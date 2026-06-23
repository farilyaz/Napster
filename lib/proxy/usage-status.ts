import type { ProxyAuthContext } from "@/lib/proxy/auth";

type UsageStatusQuota = {
    accountKind?: string | null;
    accessGrantId?: string | null;
    organizationId?: string | null;
    organizationMemberId?: string | null;
    seatLimit?: number | null;
    budgetCents?: number | null;
    usedCents?: number | null;
    reservedCents?: number | null;
    remainingCents?: number | null;
    planName?: string | null;
    planSlug?: string | null;
    periodStart?: string | null;
    periodEnd?: string | null;
    tokenUsedTokens?: number | null;
    requestCount?: number | null;
};

export function buildUsageStatusPayload(context: ProxyAuthContext, quota: UsageStatusQuota) {
    return {
        status: "ok",
        account: {
            accountKind: quota.accountKind,
            profileId: context.profileId,
            organizationId: quota.organizationId || context.organizationId || null,
            organizationMemberId: quota.organizationMemberId,
            accessGrantId: quota.accessGrantId,
            seatLimit: quota.seatLimit,
        },
        planUsage: {
            budgetCents: quota.budgetCents,
            usedCents: quota.usedCents,
            remainingCents: quota.remainingCents,
            ...(quota.planName !== undefined ? { planName: quota.planName } : {}),
            ...(quota.planSlug !== undefined ? { planSlug: quota.planSlug } : {}),
            ...(quota.periodStart !== undefined ? { periodStart: quota.periodStart } : {}),
            ...(quota.periodEnd !== undefined ? { periodEnd: quota.periodEnd } : {}),
            ...(quota.reservedCents !== undefined ? { reservedCents: quota.reservedCents } : {}),
            ...(quota.tokenUsedTokens !== undefined ? { tokenUsedTokens: quota.tokenUsedTokens } : {}),
            ...(quota.requestCount !== undefined ? { requestCount: quota.requestCount } : {}),
        },
    };
}
