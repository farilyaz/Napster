import type { ProxyAuthContext } from "@/lib/proxy/auth";

type UsageStatusQuota = {
    accountKind?: string | null;
    accessGrantId?: string | null;
    organizationId?: string | null;
    organizationMemberId?: string | null;
    seatLimit?: number | null;
    budgetCents?: number | null;
    usedCents?: number | null;
    remainingCents?: number | null;
    tokenLimitTokens?: number;
    tokenUsedTokens?: number;
    tokenRemainingTokens?: number;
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
            tokenLimitTokens: quota.tokenLimitTokens,
            tokenUsedTokens: quota.tokenUsedTokens,
            tokenRemainingTokens: quota.tokenRemainingTokens,
        },
    };
}
