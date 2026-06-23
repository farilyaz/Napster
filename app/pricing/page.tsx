"use client";

import Footer from "@/components/footer";
import LowerHero from "@/components/lowerHero";
import Navbar from "@/components/navbar";
import Trust from "@/components/trust";
import { trackSiteEvent } from "@/lib/analytics";
import { publicPlanPricing, type BillingCycle } from "@/lib/pricing";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const plans = [
    {
        name: "Pro",
        slug: "pro",
        monthlyPrice: publicPlanPricing.pro.monthlyLabel,
        yearlyPrice: publicPlanPricing.pro.yearlyLabel,
        monthlyPeriod: "/ user / month",
        yearlyPeriod: "/ user",
        yearlyNote: "2 months free included",
        description: "For builders shipping real features with manually granted Nap usage.",
        cta: "Get Pro",
        href: "/enterprise?plan=pro",
        features: [
            "Priority model access",
            "Advanced anti-slop reviews",
            "Worktree-friendly workflows",
            "Priority support",
        ],
    },
    {
        name: "Max",
        slug: "max",
        monthlyPrice: publicPlanPricing.max.monthlyLabel,
        yearlyPrice: publicPlanPricing.max.yearlyLabel,
        monthlyPeriod: "/ user / month",
        yearlyPeriod: "/ user",
        yearlyNote: "2 months free included",
        description: "For heavy usage, larger projects, and deeper manually approved coding sessions.",
        cta: "Get Max",
        href: "/enterprise?plan=max",
        features: [
            "Higher monthly usage",
            "Parallel coding workflows",
            "Advanced security checks",
            "Priority support",
        ],
    },
    {
        name: "Ultra",
        slug: "ultra",
        monthlyPrice: publicPlanPricing.ultra.monthlyLabel,
        yearlyPrice: publicPlanPricing.ultra.yearlyLabel,
        monthlyPeriod: "/ user / month",
        yearlyPeriod: "/ user",
        yearlyNote: "2 months free included",
        description: "For the highest usage, long projects, and serious production coding sessions.",
        cta: "Get Ultra",
        href: "/enterprise?plan=ultra",
        features: [
            "Highest usage tier",
            "High-reasoning coding sessions",
            "Longer project context",
            "24/7 dedicated support",
        ],
    },
    {
        name: "Custom",
        slug: "enterprise",
        monthlyPrice: publicPlanPricing.enterprise.monthlyLabel,
        yearlyPrice: publicPlanPricing.enterprise.yearlyLabel,
        description: "For teams that need governance, onboarding, and stronger deployment controls.",
        cta: "Contact Sales",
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

const initialBillingCycles = () =>
    Object.fromEntries(plans.map((plan) => [plan.slug, "monthly"])) as Record<string, BillingCycle>;

export default function Pricing() {
    const [billingCycles, setBillingCycles] = useState<Record<string, BillingCycle>>(initialBillingCycles);
    const [displayedBillingCycles, setDisplayedBillingCycles] = useState<Record<string, BillingCycle>>(initialBillingCycles);
    const [transitioningPrices, setTransitioningPrices] = useState<Record<string, boolean>>({});
    const transitionTimersRef = useRef<Record<string, number>>({});

    useEffect(() => {
        const transitionTimers = transitionTimersRef.current;
        return () => {
            Object.values(transitionTimers).forEach((timer) => window.clearTimeout(timer));
        };
    }, []);

    const changeBillingCycle = (planSlug: string, cycle: BillingCycle) => {
        if ((billingCycles[planSlug] || "monthly") === cycle) return;

        if (transitionTimersRef.current[planSlug]) {
            window.clearTimeout(transitionTimersRef.current[planSlug]);
        }

        trackSiteEvent("pricing_billing_toggle", { plan: planSlug, cycle });
        setBillingCycles((current) => {
            return { ...current, [planSlug]: cycle };
        });
        setTransitioningPrices((current) => ({ ...current, [planSlug]: true }));

        transitionTimersRef.current[planSlug] = window.setTimeout(() => {
            setDisplayedBillingCycles((current) => ({ ...current, [planSlug]: cycle }));
            window.requestAnimationFrame(() => {
                setTransitioningPrices((current) => ({ ...current, [planSlug]: false }));
            });
            delete transitionTimersRef.current[planSlug];
        }, 140);
    };

    return (
        <div className="min-h-screen bg-black text-white">
            <Navbar />

            <main className="w-full site-x-padding py-30">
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

                <section className="mt-12 grid gap-5 lg:grid-cols-4">
                    {plans.map((plan) => {
                        const billingCycle = billingCycles[plan.slug] || "monthly";
                        const displayedBillingCycle = displayedBillingCycles[plan.slug] || "monthly";
                        const isYearly = billingCycle === "yearly";
                        const isEnterprise = plan.slug === "enterprise";
                        const isDisplayedYearly = displayedBillingCycle === "yearly";
                        const price = isDisplayedYearly ? plan.yearlyPrice : plan.monthlyPrice;
                        const period = isDisplayedYearly ? plan.yearlyPeriod : plan.monthlyPeriod;

                        return (
                            <article
                                key={plan.name}
                                className="relative flex min-h-[500px] flex-col rounded-3xl bg-[#181818] p-5 text-white transition hover:-translate-y-1"
                            >
                                <div>
                                    <div className="flex items-center justify-between gap-4">
                                        <h2 className="text-2xl font-bold text-[#525252]">{plan.name}</h2>
                                        {!isEnterprise ? (
                                            <div className="flex items-center gap-3">
                                                <span className="text-sm text-[#8a8a8a]">{isYearly ? "Annual" : "Monthly"}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => changeBillingCycle(plan.slug, isYearly ? "monthly" : "yearly")}
                                                    className={`relative h-7 w-12 rounded-full p-1 transition-colors duration-300 ${
                                                        isYearly ? "bg-white" : "bg-[#2b2b2b]"
                                                    }`}
                                                    aria-label={`Switch ${plan.name} billing to ${isYearly ? "monthly" : "annual"}`}
                                                    aria-pressed={isYearly}
                                                >
                                                    <span
                                                        className={`block h-5 w-5 rounded-full shadow-sm transition-transform duration-300 ease-out ${
                                                            isYearly ? "translate-x-5 bg-black" : "translate-x-0 bg-white"
                                                        }`}
                                                    />
                                                </button>
                                            </div>
                                        ) : null}
                                    </div>
                                    {isEnterprise ? (
                                        <p className="mt-3 min-h-[60px] text-sm leading-5 text-[#9a9a9a]">
                                            {plan.description}
                                        </p>
                                    ) : null}
                                </div>

                                {!isEnterprise ? (
                                    <div
                                        className={`transition-all duration-300 ease-out ${
                                            transitioningPrices[plan.slug] ? "translate-y-1 opacity-0 blur-[1px]" : "translate-y-0 opacity-100 blur-0"
                                        }`}
                                    >
                                        <div className="mt-6 flex items-end gap-1">
                                            <span className="text-3xl font-bold tracking-[-0.04em] text-white">{price}</span>
                                            {period ? <span className="mb-1 text-xs text-[#8a8a8a]">{period}</span> : null}
                                        </div>
                                        {isDisplayedYearly && plan.yearlyNote ? (
                                            <p className="mt-1 text-sm text-[#8a8a8a]">{plan.yearlyNote}</p>
                                        ) : (
                                            <p className="mt-1 text-sm text-transparent">.</p>
                                        )}
                                    </div>
                                ) : null}

                                <p className="mt-6 text-sm font-medium text-[#b8b8b8]">Includes</p>
                                <ul className="mt-3 space-y-2">
                                    {plan.features.map((feature) => (
                                        <li key={feature} className="flex gap-3 text-sm leading-5">
                                            <span className="mt-1 shrink-0 text-[#8a8a8a]">
                                                <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                                                    <path d="M8.2 14.3 3.9 10l1.3-1.3 3 3 6.6-6.6L16.1 6z" />
                                                </svg>
                                            </span>
                                            <span className="text-[#b8b8b8]">{feature}</span>
                                        </li>
                                    ))}
                                </ul>

                                <div className="mt-auto pt-6">
                                    <Link
                                        href={plan.href}
                                        className={`inline-flex w-full items-center justify-center rounded-full px-5 py-2.5 text-sm font-medium transition ${
                                            isEnterprise
                                                ? "bg-white text-black hover:bg-[#d9d9d9]"
                                                : "bg-[#313131] text-white hover:bg-[#3d3d3d]"
                                        }`}
                                    >
                                        {plan.cta}
                                    </Link>
                                </div>
                            </article>
                        );
                    })}
                </section>
            </main>

            <Trust />
            <LowerHero />
            <Footer />
        </div>
    );
}
