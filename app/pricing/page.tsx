"use client";

import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import { trackSiteEvent } from "@/lib/analytics";
import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

declare global {
    interface Window {
        Razorpay?: new (options: RazorpayOptions) => { open: () => void };
    }
}

type RazorpayResponse = {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
};

type RazorpayOptions = {
    key: string;
    amount: number;
    currency: string;
    name: string;
    description: string;
    order_id: string;
    prefill?: { email?: string };
    theme?: { color?: string };
    handler: (response: RazorpayResponse) => void;
    modal?: { ondismiss?: () => void };
};

const plans = [
    {
        name: "Hobby",
        slug: "hobby",
        monthlyPrice: "₹0",
        yearlyPrice: "₹0",
        description: "For exploring Nap CLI on personal projects and small experiments.",
        cta: "Start free",
        href: "/login",
        features: [
            "1,000 monthly agent actions",
            "Basic CLI workflows",
            "Community support",
            "Security-aware suggestions",
        ],
    },
    {
        name: "Pro",
        slug: "pro",
        monthlyPrice: "₹1",
        yearlyPrice: "₹1",
        monthlyPeriod: "/ month",
        yearlyPeriod: "/ year",
        yearlyNote: "Test payment amount",
        description: "For builders shipping real features with more reviews and faster iteration.",
        cta: "Get Pro",
        href: "/login",
        featured: true,
        paid: true,
        features: [
            "10,000 monthly agent actions",
            "Priority model access",
            "Advanced anti-slop reviews",
            "Worktree-friendly workflows",
            "Priority support",
        ],
    },
    {
        name: "Ultra",
        slug: "ultra",
        monthlyPrice: "₹2",
        yearlyPrice: "₹2",
        monthlyPeriod: "/ month",
        yearlyPeriod: "/ year",
        yearlyNote: "Test payment amount",
        description: "For heavy usage, larger projects, and deeper security-focused coding sessions.",
        cta: "Get Ultra",
        href: "/login",
        paid: true,
        features: [
            "100,000 monthly agent actions",
            "High-reasoning coding sessions",
            "Security review workflows",
            "Longer project context",
            "24/7 dedicated support",
        ],
    },
    {
        name: "Enterprise",
        slug: "enterprise",
        monthlyPrice: "Custom",
        yearlyPrice: "Custom",
        description: "For teams that need governance, onboarding, and stronger deployment controls.",
        cta: "Contact sales",
        href: "/enterprise",
        features: [
            "Custom usage limits",
            "Team onboarding",
            "Governance and approval controls",
            "Private support channel",
            "Security-first rollout help",
        ],
    },
];

type BillingCycle = "monthly" | "yearly";

function loadRazorpayScript() {
    return new Promise<boolean>((resolve) => {
        if (window.Razorpay) {
            resolve(true);
            return;
        }

        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
    });
}

export default function Pricing() {
    const [billingCycle, setBillingCycle] = useState<BillingCycle>("monthly");
    const [displayedBillingCycle, setDisplayedBillingCycle] = useState<BillingCycle>("monthly");
    const [priceTransitioning, setPriceTransitioning] = useState(false);
    const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
    const [message, setMessage] = useState("");
    const transitionTimerRef = useRef<number | null>(null);
    const router = useRouter();
    const isYearly = displayedBillingCycle === "yearly";
    const configured = isSupabaseConfigured();

    const supabase = useMemo(() => {
        if (!configured) return null;
        return createSupabaseBrowserClient();
    }, [configured]);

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

    const startPayment = async (planSlug: string, planName: string) => {
        setMessage("");
        trackSiteEvent("payment_started", { plan: planSlug, billing_cycle: billingCycle });

        if (!configured || !supabase) {
            trackSiteEvent("payment_blocked", { plan: planSlug, reason: "supabase_not_configured" });
            setMessage("Supabase is not connected yet. Add your Supabase keys before accepting payments.");
            return;
        }

        setLoadingPlan(planSlug);

        const { data } = await supabase.auth.getSession();
        const session = data.session;

        if (!session?.access_token) {
            trackSiteEvent("payment_login_required", { plan: planSlug });
            router.push(`/login?next=/pricing&plan=${planSlug}&billing=${billingCycle}`);
            return;
        }

        const scriptLoaded = await loadRazorpayScript();
        if (!scriptLoaded || !window.Razorpay) {
            setLoadingPlan(null);
            trackSiteEvent("payment_failed", { plan: planSlug, reason: "razorpay_script" });
            setMessage("Could not load Razorpay checkout. Please refresh and try again.");
            return;
        }

        const orderResponse = await fetch("/api/razorpay/create-order", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${session.access_token}`,
            },
            body: JSON.stringify({
                planSlug,
                billingCycle,
                accountKind: "individual",
            }),
        });

        const order = await orderResponse.json();

        if (!orderResponse.ok) {
            setLoadingPlan(null);
            trackSiteEvent("payment_failed", { plan: planSlug, reason: order.error || "order_create_failed" });
            setMessage(order.error || "Could not start payment.");
            return;
        }

        trackSiteEvent("payment_order_created", { plan: planSlug, amount: order.amount, currency: order.currency });
        const checkout = new window.Razorpay({
            key: order.keyId,
            amount: order.amount,
            currency: order.currency,
            name: "Nap Code",
            description: `${planName} ${billingCycle} subscription`,
            order_id: order.orderId,
            prefill: {
                email: session.user.email ?? undefined,
            },
            theme: {
                color: "#000000",
            },
            handler: async (response) => {
                const { data: latestSessionData } = await supabase.auth.getSession();
                const latestSession = latestSessionData.session;

                if (!latestSession?.access_token) {
                    setLoadingPlan(null);
                    trackSiteEvent("payment_failed", { plan: planSlug, reason: "session_expired_before_verify" });
                    setMessage("Your login expired before verification. Please log in again and retry payment.");
                    router.push(`/login?next=/pricing&plan=${planSlug}&billing=${billingCycle}`);
                    return;
                }

                const verifyResponse = await fetch("/api/razorpay/verify-payment", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${latestSession.access_token}`,
                    },
                    body: JSON.stringify(response),
                });

                const verifyResult = await verifyResponse.json();
                setLoadingPlan(null);

                if (!verifyResponse.ok) {
                    trackSiteEvent("payment_failed", { plan: planSlug, reason: verifyResult.error || "verification_failed" });
                    setMessage(verifyResult.error || "Payment was completed but verification failed.");
                    return;
                }

                trackSiteEvent("payment_succeeded", { plan: planSlug, payment_id: response.razorpay_payment_id });
                router.push("/dashboard");
            },
            modal: {
                ondismiss: () => {
                    trackSiteEvent("payment_dismissed", { plan: planSlug });
                    setLoadingPlan(null);
                },
            },
        });

        checkout.open();
    };

    return (
        <div className="min-h-screen bg-black text-white">
            <Navbar />

            <main className="w-full px-6 py-30 sm:px-10 lg:px-20">
                <section className="mx-auto w-full">
                    <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">

                            <h1 className="text-3xl text-left w-full sm:text-5xl">
                                Pricing
                            </h1>
                            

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
                    {message ? <p className="mt-6 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm text-[#d9d9d9]">{message}</p> : null}
                </section>

                <section className="mt-16 grid gap-3 lg:grid-cols-4">
                    {plans.map((plan) => {
                        const price = isYearly ? plan.yearlyPrice : plan.monthlyPrice;
                        const period = isYearly ? plan.yearlyPeriod : plan.monthlyPeriod;
                        const isLoading = loadingPlan === plan.slug;

                        return (
                            <article
                                key={plan.name}
                                className={`relative flex min-h-[540px] flex-col rounded border p-6 transition hover:-translate-y-1 ${
                                    plan.featured
                                        ? "border-white bg-white text-black shadow-[0_30px_120px_rgba(255,255,255,0.18)]"
                                        : "border-white/10 bg-[#0b0b0b] text-white hover:border-white/25"
                                }`}
                            >
                                {plan.featured ? (
                                    <span className="absolute right-5 top-5 rounded-full bg-black px-3 py-1 text-xs font-medium text-white">
                                        Popular
                                    </span>
                                ) : null}

                                <div>
                                    <h2 className="text-2xl font-medium">{plan.name}</h2>
                                    <p className={`mt-4 min-h-[72px] text-sm leading-6 ${plan.featured ? "text-black/65" : "text-[#9a9a9a]"}`}>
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
                                        {period ? <span className={plan.featured ? "mb-1 text-sm text-black/55" : "mb-1 text-sm text-[#8a8a8a]"}>{period}</span> : null}
                                    </div>
                                    {isYearly && plan.yearlyNote ? (
                                        <p className={`mt-2 text-sm ${plan.featured ? "text-black/55" : "text-[#8a8a8a]"}`}>{plan.yearlyNote}</p>
                                    ) : (
                                        <p className="mt-2 text-sm text-transparent">.</p>
                                    )}
                                </div>

                                {plan.paid ? (
                                    <button
                                        type="button"
                                        onClick={() => startPayment(plan.slug, plan.name)}
                                        disabled={Boolean(loadingPlan)}
                                        className={`mt-8 inline-flex w-full items-center justify-center rounded-full px-5 py-3 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-60 ${
                                            plan.featured
                                                ? "bg-black text-white hover:bg-black/85"
                                                : "bg-white text-black hover:bg-[#d9d9d9]"
                                        }`}
                                    >
                                        {isLoading ? "Opening Razorpay..." : plan.cta}
                                    </button>
                                ) : (
                                    <Link
                                        href={`${plan.href}?billing=${billingCycle}&plan=${plan.slug}`}
                                        className={`mt-8 inline-flex w-full items-center justify-center rounded-full px-5 py-3 text-sm font-medium transition ${
                                            plan.featured
                                                ? "bg-black text-white hover:bg-black/85"
                                                : "bg-white text-black hover:bg-[#d9d9d9]"
                                        }`}
                                    >
                                        {plan.cta}
                                    </Link>
                                )}

                                <div className={`my-7 h-px ${plan.featured ? "bg-black/10" : "bg-white/10"}`} />

                                <p className={`text-sm font-medium ${plan.featured ? "text-black" : "text-white"}`}>Includes</p>
                                <ul className="mt-4 space-y-3">
                                    {plan.features.map((feature) => (
                                        <li key={feature} className="flex gap-3 text-sm leading-6">
                                            <span className={`mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full ${plan.featured ? "bg-black text-white" : "bg-white/10 text-white"}`}>
                                                <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
                                                    <path d="M8.2 14.3 3.9 10l1.3-1.3 3 3 6.6-6.6L16.1 6z" />
                                                </svg>
                                            </span>
                                            <span className={plan.featured ? "text-black/70" : "text-[#b8b8b8]"}>{feature}</span>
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
