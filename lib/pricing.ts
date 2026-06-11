export type BillingCycle = "monthly" | "yearly";

export type PublicPlanPricing = {
    monthlyPriceCents: number | null;
    yearlyPriceCents: number | null;
    currency: string;
    monthlyLabel: string;
    yearlyLabel: string;
};

export const publicPlanPricing: Record<string, PublicPlanPricing> = {
    hobby: {
        monthlyPriceCents: 0,
        yearlyPriceCents: 0,
        currency: "USD",
        monthlyLabel: "$0",
        yearlyLabel: "$0",
    },
    pro: {
        monthlyPriceCents: 2000,
        yearlyPriceCents: 20000,
        currency: "USD",
        monthlyLabel: "$20",
        yearlyLabel: "$200",
    },
    ultra: {
        monthlyPriceCents: 5000,
        yearlyPriceCents: 50000,
        currency: "USD",
        monthlyLabel: "$50",
        yearlyLabel: "$500",
    },
    enterprise: {
        monthlyPriceCents: null,
        yearlyPriceCents: null,
        currency: "USD",
        monthlyLabel: "Custom",
        yearlyLabel: "Custom",
    },
};

export function getPublicPlanPricing(slug?: string | null) {
    if (!slug) return null;
    return publicPlanPricing[slug] || null;
}

export function getPublicPlanAmount(slug: string | null | undefined, billingCycle: BillingCycle = "monthly") {
    const pricing = getPublicPlanPricing(slug);
    if (!pricing) return null;

    const amountCents = billingCycle === "yearly" ? pricing.yearlyPriceCents : pricing.monthlyPriceCents;
    if (amountCents === null) return null;

    return {
        amountCents,
        currency: pricing.currency,
    };
}
