"use client";

import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import { trackSiteEvent } from "@/lib/analytics";
import { publicPlanPricing, type BillingCycle } from "@/lib/pricing";
import Link from "next/link";
import { useState } from "react";

const plans = [
    {
        name: "pro",
        slug: "pro",
        monthlyPrice: publicPlanPricing.pro.monthlyLabel,
        yearlyPrice: publicPlanPricing.pro.yearlyLabel,
        monthlyPeriod: "/ month",
        yearlyPeriod: "/ year",
        yearlyNote: "2 months included",
        description: "For builders shipping real features with manually granted Nap usage.",
        cta: "Request access",
        href: "/enterprise?plan=pro",
        popular: true,
        features: [
            "Priority model access",
            "Advanced anti-slop reviews",
            "Worktree-friendly workflows",
            "Priority support",
        ],
    },
    {
        name: "max",
        slug: "ultra",
        monthlyPrice: publicPlanPricing.ultra.monthlyLabel,
        yearlyPrice: publicPlanPricing.ultra.yearlyLabel,
        monthlyPeriod: "/ month",
        yearlyPeriod: "/ year",
        yearlyNote: "2 months included",
        description: "For heavy usage, larger projects, and deeper manually approved coding sessions.",
        cta: "Request access",
        href: "/enterprise?plan=ultra",
        features: [
            "High-reasoning coding sessions",
            "Security review workflows",
            "Longer project context",
            "24/7 dedicated support",
        ],
    },
    {
        name: "custom",
        slug: "enterprise",
        monthlyPrice: publicPlanPricing.enterprise.monthlyLabel,
        yearlyPrice: publicPlanPricing.enterprise.yearlyLabel,
        description: "For teams that need governance, onboarding, and stronger deployment controls.",
        cta: "Contact sales",
        href: "/enterprise?plan=enterprise",
        features: [
            "Custom usage limits",
            "Team onboarding",
            "Governance and approval controls",
            "Private support channel",
            "Security-first rollout help",
        ],
    },
];

export default function Pricing() {
    const [billingCycles, setBillingCycles] = useState<Record<string, BillingCycle>>(() =>
        Object.fromEntries(plans.map((plan) => [plan.slug, "monthly"])) as Record<string, BillingCycle>,
    );

    const changeBillingCycle = (planSlug: string, cycle: BillingCycle) => {
        setBillingCycles((current) => {
            if (current[planSlug] === cycle) return current;
            trackSiteEvent("pricing_billing_toggle", { plan: planSlug, cycle });
            return { ...current, [planSlug]: cycle };
        });
    };

    return (
        <div className="min-h-screen bg-[#181818] text-white">
            <Navbar />

            <main className="w-full px-6 py-30 sm:px-10 lg:px-20">
                <section className="mx-auto w-full">
                    <div>
                        <div>
                            <h1 className="text-left text-3xl font-bold sm:text-5xl">
                                <span className="text-[#3D3D3D]">Flexible.</span>{" "}
                                <span className="text-white">Pricing.</span>
                            </h1>
                            <p className="mt-4 max-w-3xl text-sm leading-6 text-[#9a9a9a]">Pricing plans for the Enterprise access to your teams</p>
                        </div>
                    </div>
                </section>

                <section className="mt-16 grid gap-6 lg:grid-cols-3">
                    {plans.map((plan) => {
                        const billingCycle = billingCycles[plan.slug] || "monthly";
                        const isYearly = billingCycle === "yearly";
                        const isEnterprise = plan.slug === "enterprise";
                        const price = isYearly ? plan.yearlyPrice : plan.monthlyPrice;
                        const period = isYearly ? plan.yearlyPeriod : plan.monthlyPeriod;

                        return (
                            <article
                                key={plan.name}
                                className="relative flex min-h-[540px] flex-col rounded-3xl bg-[#181818] p-6 text-white transition hover:-translate-y-1"
                            >
                                {plan.popular ? (
                                    <span className="absolute right-5 top-5 rounded-full bg-black px-3 py-1 text-xs font-medium text-white ring-1 ring-white/15">
                                        Popular
                                    </span>
                                ) : null}
                                <div>
                                    <h2 className="text-2xl font-medium text-[#525252]">{plan.name}</h2>
                                    <p className="mt-4 min-h-[72px] text-sm leading-6 text-[#9a9a9a]">
                                        {plan.description}
                                    </p>
                                </div>

                                {!isEnterprise ? (
                                    <div className="mt-6 flex items-center justify-between gap-4">
                                        <span className="text-sm text-[#8a8a8a]">{isYearly ? "Yearly" : "Monthly"}</span>
                                        <button
                                            type="button"
                                            onClick={() => changeBillingCycle(plan.slug, isYearly ? "monthly" : "yearly")}
                                            className={`relative h-8 w-14 rounded-full p-1 transition-colors duration-300 ${
                                                isYearly ? "bg-white" : "bg-[#2b2b2b]"
                                            }`}
                                            aria-label={`Switch ${plan.name} billing to ${isYearly ? "monthly" : "yearly"}`}
                                            aria-pressed={isYearly}
                                        >
                                            <span
                                                className={`block h-6 w-6 rounded-full shadow-sm transition-transform duration-300 ease-out ${
                                                    isYearly ? "translate-x-6 bg-black" : "translate-x-0 bg-white"
                                                }`}
                                            />
                                        </button>
                                    </div>
                                ) : null}

                                <div className="transition-all duration-200 ease-out">
                                    <div className="mt-8 flex items-end gap-1">
                                        <span className="text-4xl font-medium tracking-[-0.05em]">{price}</span>
                                        {period ? <span className="mb-1 text-sm text-[#8a8a8a]">{period}</span> : null}
                                    </div>
                                    {isYearly && plan.yearlyNote ? (
                                        <p className="mt-2 text-sm text-[#8a8a8a]">{plan.yearlyNote}</p>
                                    ) : (
                                        <p className="mt-2 text-sm text-transparent">.</p>
                                    )}
                                </div>

                                <Link
                                    href={isEnterprise ? plan.href : `${plan.href}&billing=${billingCycle}`}
                                    className="mt-8 inline-flex w-full items-center justify-center rounded-full bg-white px-5 py-3 text-sm font-medium text-black transition hover:bg-[#d9d9d9]"
                                >
                                    {plan.cta}
                                </Link>

                                <div className="my-7 h-px bg-white/10" />

                                <p className="text-sm font-medium text-white">Includes</p>
                                <ul className="mt-4 space-y-3">
                                    {plan.features.map((feature) => (
                                        <li key={feature} className="flex gap-3 text-sm leading-6">
                                            <span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white/10 text-white">
                                                <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
                                                    <path d="M8.2 14.3 3.9 10l1.3-1.3 3 3 6.6-6.6L16.1 6z" />
                                                </svg>
                                            </span>
                                            <span className="text-[#b8b8b8]">{feature}</span>
                                        </li>
                                    ))}
                                </ul>
                            </article>
                        );
                    })}
                </section>
            </main>

            <Footer />
        </div>
    );
}
