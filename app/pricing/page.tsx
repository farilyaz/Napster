import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import Link from "next/link";

const plans = [
    {
        name: "Hobby",
        price: "Free",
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
        price: "$20",
        period: "/ month",
        description: "For builders shipping real features with more reviews and faster iteration.",
        cta: "Get Pro",
        href: "/login",
        featured: true,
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
        price: "$40",
        period: "/ month",
        description: "For heavy usage, larger projects, and deeper security-focused coding sessions.",
        cta: "Get Ultra",
        href: "/login",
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
        price: "Custom",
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

const included = [
    "Nap CLI installation and updates",
    "Terminal-first coding workflows",
    "Anti-slop code review prompts",
    "Security-sensitive change guidance",
    "Existing codebase support",
];

export default function Pricing() {
    return (
        <div className="min-h-screen bg-black text-white">
            <Navbar />

            <main className="w-full px-6 py-16 sm:px-10 lg:px-20">
                <section className="mx-auto max-w-4xl text-center">
                    <h1 className="mt-5 text-3xl font-medium  sm:text-5xl">
                        Pricing
                    </h1>
                    <p className="mx-auto mt-6 max-w-3xl text-lg leading-8 text-[#b8b8b8]">
                        Choose the Nap plan that fits how often you want secure, anti-slop coding help inside your terminal.
                    </p>
                </section>

                <section className="mt-16 grid gap-5 lg:grid-cols-4">
                    {plans.map((plan) => (
                        <article
                            key={plan.name}
                            className={`relative flex min-h-[520px] flex-col rounded border p-6 transition hover:-translate-y-1 ${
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

                            <div className="mt-8 flex items-end gap-1">
                                <span className="text-4xl font-medium tracking-[-0.05em]">{plan.price}</span>
                                {plan.period ? <span className={plan.featured ? "mb-1 text-sm text-black/55" : "mb-1 text-sm text-[#8a8a8a]"}>{plan.period}</span> : null}
                            </div>

                            <Link
                                href={plan.href}
                                className={`mt-8 inline-flex w-full items-center justify-center rounded-full px-5 py-3 text-sm font-medium transition ${
                                    plan.featured
                                        ? "bg-black text-white hover:bg-black/85"
                                        : "bg-white text-black hover:bg-[#d9d9d9]"
                                }`}
                            >
                                {plan.cta}
                            </Link>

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
                    ))}
                </section>

                
            </main>

            <Footer />
        </div>
    );
}
