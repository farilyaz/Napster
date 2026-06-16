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
    max: {
        monthlyPriceCents: 4000,
        yearlyPriceCents: 40000,
        currency: "USD",
        monthlyLabel: "$40",
        yearlyLabel: "$400",
    },
    ultra: {
        monthlyPriceCents: 10000,
        yearlyPriceCents: 100000,
        currency: "USD",
        monthlyLabel: "$100",
        yearlyLabel: "$1000",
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
