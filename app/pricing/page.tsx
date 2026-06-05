"use client";

import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import { trackSiteEvent } from "@/lib/analytics";
import { publicPlanPricing, type BillingCycle } from "@/lib/pricing";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const plans = [
    {
        name: "Testing",
        slug: "hobby",
        monthlyPrice: publicPlanPricing.hobby.monthlyLabel,
        yearlyPrice: publicPlanPricing.hobby.yearlyLabel,
        description: "For exploring Nap CLI on personal projects and small experiments.",
        cta: "Start free",
        href: "/login",
        features: [
            "Basic CLI workflows",
            "Community support",
            "Security-aware suggestions",
        ],
    },
    {
        name: "Pro",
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
        name: "Ultra",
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
        name: "Enterprise",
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
    const [billingCycle, setBillingCycle] = useState<BillingCycle>("monthly");
    const [displayedBillingCycle, setDisplayedBillingCycle] = useState<BillingCycle>("monthly");
    const [priceTransitioning, setPriceTransitioning] = useState(false);
    const transitionTimerRef = useRef<number | null>(null);
    const isYearly = displayedBillingCycle === "yearly";

    useEffect(() => {
        return () => {
            if (transitionTimerRef.current) window.clearTimeout(transitionTimerRef.current);
        };
    }, []);

    const changeBillingCycle = (cycle: BillingCycle) => {
        if (cycle === billingCycle) return;
        trackSiteEvent("pricing_billing_toggle", { cycle });
        if (transitionTimerRef.current) window.clearTimeout(transitionTimerRef.current);
        setBillingCycle(cycle);
        setPriceTransitioning(true);
        transitionTimerRef.current = window.setTimeout(() => {
            setDisplayedBillingCycle(cycle);
            setPriceTransitioning(false);
            transitionTimerRef.current = null;
        }, 120);
    };

    return (
        <div className="min-h-screen bg-black text-white">
            <Navbar />

            <main className="w-full px-6 py-30 sm:px-10 lg:px-20">
                <section className="mx-auto w-full">
                    <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <h1 className="text-left text-3xl font-bold sm:text-5xl">
                                <span className="text-[#3D3D3D]">Flexible.</span>{" "}
                                <span className="text-white">Pricing.</span>
                            </h1>
                            <p className="mt-4 max-w-3xl text-sm leading-6 text-[#9a9a9a]">Pricing plans for the Enterprise access to your teams</p>
                        </div>

                        <div className="relative grid w-[218px] grid-cols-2 rounded-full border border-white/10 bg-[#0b0b0b] p-1 text-sm">
                            <span
                                className={`absolute left-1 top-1 h-[calc(100%-0.5rem)] w-[calc(50%-0.25rem)] rounded-full bg-white shadow-[0_8px_24px_rgba(255,255,255,0.12)] transition-transform duration-300 ease-out ${
                                    billingCycle === "yearly" ? "translate-x-full" : "translate-x-0"
                                }`}
                                aria-hidden="true"
                            />
                            <button
                                type="button"
                                onClick={() => changeBillingCycle("monthly")}
                                className={`relative z-10 rounded-full px-5 py-2 transition-colors duration-300 ${
                                    billingCycle === "monthly" ? "text-black" : "text-[#b8b8b8] hover:text-white"
                                }`}
                            >
                                Monthly
                            </button>
                            <button
                                type="button"
                                onClick={() => changeBillingCycle("yearly")}
                                className={`relative z-10 rounded-full px-5 py-2 transition-colors duration-300 ${
                                    billingCycle === "yearly" ? "text-black" : "text-[#b8b8b8] hover:text-white"
                                }`}
                            >
                                Yearly
                            </button>
                        </div>
                    </div>
                </section>

                <section className="mt-16 grid gap-3 lg:grid-cols-4">
                    {plans.map((plan) => {
                        const price = isYearly ? plan.yearlyPrice : plan.monthlyPrice;
                        const period = isYearly ? plan.yearlyPeriod : plan.monthlyPeriod;
                        const isPro = plan.slug === "pro";

                        return (
                            <article
                                key={plan.name}
                                className={`relative flex min-h-[540px] flex-col rounded p-6 transition hover:-translate-y-1 ${
                                    isPro
                                        ? "border border-white bg-white text-black hover:border-white"
                                        : "border border-white/10 bg-[#0b0b0b] text-white hover:border-white/25"
                                }`}
                            >
                                {plan.popular ? (
                                    <span className="absolute right-5 top-5 rounded-full bg-black px-3 py-1 text-xs font-medium text-white ring-1 ring-white/15">
                                        Popular
                                    </span>
                                ) : null}
                                <div>
                                    <h2 className="text-2xl font-medium">{plan.name}</h2>
                                    <p className={`mt-4 min-h-[72px] text-sm leading-6 ${isPro ? "text-[#4d4d4d]" : "text-[#9a9a9a]"}`}>
                                        {plan.description}
                                    </p>
                                </div>

                                <div
                                    className={`transition-all duration-200 ease-out ${
                                        priceTransitioning ? "translate-y-1 opacity-0" : "translate-y-0 opacity-100"
                                    }`}
                                >
                                    <div className="mt-8 flex items-end gap-1">
                                        <span className="text-4xl font-medium tracking-[-0.05em]">{price}</span>
                                        {period ? <span className={`mb-1 text-sm ${isPro ? "text-[#5f5f5f]" : "text-[#8a8a8a]"}`}>{period}</span> : null}
                                    </div>
                                    {isYearly && plan.yearlyNote ? (
                                        <p className={`mt-2 text-sm ${isPro ? "text-[#5f5f5f]" : "text-[#8a8a8a]"}`}>{plan.yearlyNote}</p>
                                    ) : (
                                        <p className="mt-2 text-sm text-transparent">.</p>
                                    )}
                                </div>

                                <Link
                                    href={plan.slug === "hobby" ? `${plan.href}?billing=${billingCycle}&plan=${plan.slug}` : `${plan.href}&billing=${billingCycle}`}
                                    className={`mt-8 inline-flex w-full items-center justify-center rounded-full px-5 py-3 text-sm font-medium transition ${
                                        isPro
                                            ? "bg-black text-white hover:bg-[#2b2b2b]"
                                            : "bg-white text-black hover:bg-[#d9d9d9]"
                                    }`}
                                >
                                    {plan.cta}
                                </Link>

                                <div className={`my-7 h-px ${isPro ? "bg-black/10" : "bg-white/10"}`} />

                                <p className={`text-sm font-medium ${isPro ? "text-black" : "text-white"}`}>Includes</p>
                                <ul className="mt-4 space-y-3">
                                    {plan.features.map((feature) => (
                                        <li key={feature} className="flex gap-3 text-sm leading-6">
                                            <span className={`mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full ${isPro ? "bg-black/10 text-black" : "bg-white/10 text-white"}`}>
                                                <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
                                                    <path d="M8.2 14.3 3.9 10l1.3-1.3 3 3 6.6-6.6L16.1 6z" />
                                                </svg>
                                            </span>
                                            <span className={isPro ? "text-[#3f3f3f]" : "text-[#b8b8b8]"}>{feature}</span>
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
