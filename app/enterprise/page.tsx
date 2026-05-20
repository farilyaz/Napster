import FAQ from "@/components/faqs";
import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import Trust from "@/components/trust";
import Image from "next/image";
import Link from "next/link";

type IconName = "shield" | "users" | "chart" | "lock" | "terminal" | "settings" | "check" | "arrow";

const enterprisePillars = [
    {
        title: "Centralized governance",
        description: "Create organization spaces, assign admins, manage seats, and keep billing ownership separate from day-to-day engineering work.",
        icon: "settings" as IconName,
    },
    {
        title: "Security-first coding",
        description: "Use Nap CLI for review-heavy workflows around authentication, payments, API handlers, database policies, and sensitive production code.",
        icon: "shield" as IconName,
    },
    {
        title: "Usage visibility",
        description: "Track actions, tokens, seats, spend, billing periods, and team-level activity from the dashboard instead of guessing where usage went.",
        icon: "chart" as IconName,
    },
];

const capabilities = [
    "Organization accounts with owner, admin, billing, member, and viewer roles",
    "Seat-based subscriptions with monthly and yearly billing support",
    "Team usage analytics for actions, tokens, daily activity, and spending",
    "Shared rules and command workflows for consistent engineering output",
    "Security-aware review loops for auth, payments, APIs, secrets, and RLS",
    "Centralized invoices, billing periods, payment records, and plan history",
];

const workflow = [
    {
        step: "01",
        title: "Map your teams",
        description: "We help define organization structure, owners, seats, usage boundaries, and the first repositories where Nap should be introduced.",
    },
    {
        step: "02",
        title: "Set safe defaults",
        description: "Admins configure review expectations, approval rules, billing ownership, security-sensitive areas, and command habits before broad rollout.",
    },
    {
        step: "03",
        title: "Roll out gradually",
        description: "Start with review, documentation, and contained implementation tasks, then expand into larger engineering workflows once the team is comfortable.",
    },
];

const comparison = [
    ["Best for", "Individual builders", "Engineering teams and companies"],
    ["Accounts", "Single user", "Individuals plus organizations"],
    ["Billing", "Self-serve subscription", "Seat-based billing and invoices"],
    ["Visibility", "Personal usage", "Team usage, spend, and member activity"],
    ["Controls", "Account settings", "Roles, admin controls, and shared rules"],
    ["Support", "Standard support", "Priority onboarding and rollout support"],
];

function Icon({ name, className = "h-4 w-4" }: { name: IconName; className?: string }) {
    const iconClass = `${className} shrink-0`;

    if (name === "shield") {
        return <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M12 3.5 19 6v5.5c0 4.1-2.8 7.6-7 9-4.2-1.4-7-4.9-7-9V6Z" /><path d="m9 12 2 2 4-4" /></svg>;
    }

    if (name === "users") {
        return <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M8.5 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" /><path d="M15.5 10a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" /><path d="M3.5 19c.7-3.2 2.5-5 5-5s4.3 1.8 5 5" /><path d="M13.5 14.2c2.9.2 4.8 1.9 5.5 4.8" /></svg>;
    }

    if (name === "chart") {
        return <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 19h16" /><path d="M7 16V9" /><path d="M12 16V5" /><path d="M17 16v-4" /></svg>;
    }

    if (name === "lock") {
        return <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>;
    }

    if (name === "terminal") {
        return <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2" /><path d="m7 9 3 3-3 3" /><path d="M13 16h4" /></svg>;
    }

    if (name === "settings") {
        return <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M12 8.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7Z" /><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.5-2.4 1a7 7 0 0 0-2-1.2L14.2 3h-4.4l-.3 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.5 2 1.5A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.5 2 3.5 2.4-1a7 7 0 0 0 2 1.2l.3 2.6h4.4l.3-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.5-2-1.5c.1-.4.1-.8.1-1.2Z" /></svg>;
    }

    if (name === "arrow") {
        return <svg viewBox="0 0 20 20" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 10h11" /><path d="m10 5 5 5-5 5" /></svg>;
    }

    return <svg viewBox="0 0 20 20" className={iconClass} fill="currentColor" aria-hidden="true"><path d="M8.2 14.3 3.9 10l1.3-1.3 3 3 6.6-6.6L16.1 6z" /></svg>;
}

export default function Enterprise() {
    return (
        <div className="min-h-screen bg-black text-white">
            <Navbar />

            <main>
                <section className="px-6 pb-16 pt-14 sm:px-10 lg:px-20 lg:pb-24 lg:pt-20">
                    <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
                        <div>
                            <p className="text-sm text-[#8a8a8a]">Nap Enterprise</p>
                            <h1 className="mt-5 max-w-4xl text-4xl font-medium tracking-[-0.055em] text-white sm:text-5xl lg:text-6xl">
                                Secure AI coding workflows for teams that ship serious software.
                            </h1>
                            <p className="mt-6 max-w-2xl text-base leading-7 text-[#b8b8b8]">
                                Nap Enterprise brings organization accounts, team usage tracking, shared rules, billing controls, and security-focused CLI workflows into one clean operating layer for engineering teams.
                            </p>
                            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                                <a href="mailto:support@nap-code.com?subject=Nap%20Enterprise" className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black transition hover:bg-[#d9d9d9]">
                                    Contact sales
                                    <Icon name="arrow" />
                                </a>
                                <Link href="/docs/overview" className="inline-flex items-center justify-center rounded-full bg-[#161616] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#242424]">
                                    Read docs
                                </Link>
                            </div>
                        </div>

                        <div className="rounded-xl bg-[#0b0b0b] p-3">
                            <Image src="/images/evals.png" alt="Nap Enterprise dashboard and evaluation preview" width={1200} height={760} className="w-full rounded-lg object-cover" priority />
                            <div className="grid gap-2 pt-3 sm:grid-cols-3">
                                {["Seats", "Usage", "Security"].map((label) => (
                                    <div key={label} className="rounded-xl bg-black px-4 py-3">
                                        <p className="text-xs text-[#707070]">Enterprise</p>
                                        <p className="mt-1 text-sm text-white">{label}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                <section className="px-6 py-10 sm:px-10 lg:px-20">
                    <div className="grid gap-3 lg:grid-cols-3">
                        {enterprisePillars.map((pillar) => (
                            <article key={pillar.title} className="rounded-xl bg-[#0b0b0b] p-6">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#161616] text-white">
                                    <Icon name={pillar.icon} className="h-5 w-5" />
                                </div>
                                <h2 className="mt-5 text-xl font-medium tracking-[-0.025em]">{pillar.title}</h2>
                                <p className="mt-3 text-sm leading-6 text-[#9a9a9a]">{pillar.description}</p>
                            </article>
                        ))}
                    </div>
                </section>

                <section className="px-6 py-14 sm:px-10 lg:px-20">
                    <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
                        <div>
                            <p className="text-sm text-[#8a8a8a]">What teams get</p>
                            <h2 className="mt-3 text-3xl font-medium tracking-[-0.04em]">A controlled layer for AI-assisted engineering.</h2>
                            <p className="mt-4 text-sm leading-7 text-[#a7a7a7]">
                                Enterprise is designed for teams that want the speed of a coding agent without losing visibility, accountability, or security review. It keeps Nap useful for individual engineers while giving admins the controls they need.
                            </p>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                            {capabilities.map((capability) => (
                                <div key={capability} className="flex gap-3 rounded-xl bg-[#0b0b0b] p-4 text-sm leading-6 text-[#b8b8b8]">
                                    <Icon name="check" className="mt-0.5 h-5 w-5 text-white" />
                                    <span>{capability}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="px-6 py-14 sm:px-10 lg:px-20">
                    <div className="rounded-xl bg-[#0b0b0b] p-6 sm:p-8">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                            <div>
                                <p className="text-sm text-[#8a8a8a]">Security and governance</p>
                                <h2 className="mt-3 text-3xl font-medium tracking-[-0.04em]">Built for the risky parts of real codebases.</h2>
                            </div>
                            <Link href="/docs/security" className="inline-flex w-max items-center gap-2 rounded-full bg-[#161616] px-4 py-2 text-sm text-white transition hover:bg-[#242424]">
                                Security docs
                                <Icon name="arrow" />
                            </Link>
                        </div>
                        <div className="mt-8 grid gap-3 md:grid-cols-3">
                            {[
                                ["Auth and permissions", "Review login flows, protected routes, session handling, and role checks before they reach production."],
                                ["Payments and billing", "Inspect payment callbacks, subscription state, invoices, and database records with a security-first lens."],
                                ["Database policies", "Keep Supabase tables, RLS assumptions, organization membership, and usage tracking understandable."],
                            ].map(([title, description]) => (
                                <div key={title} className="rounded-xl bg-black p-5">
                                    <Icon name="lock" className="h-5 w-5 text-white" />
                                    <h3 className="mt-4 text-base font-medium">{title}</h3>
                                    <p className="mt-3 text-sm leading-6 text-[#8f8f8f]">{description}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="px-6 py-14 sm:px-10 lg:px-20">
                    <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
                        <div>
                            <p className="text-sm text-[#8a8a8a]">Rollout</p>
                            <h2 className="mt-3 text-3xl font-medium tracking-[-0.04em]">Adopt Nap without turning your process upside down.</h2>
                            <p className="mt-4 text-sm leading-7 text-[#a7a7a7]">
                                The best rollout is boring in the right way: clear owners, limited first use cases, visible usage, and review rules that match your engineering culture.
                            </p>
                        </div>
                        <div className="space-y-3">
                            {workflow.map((item) => (
                                <article key={item.step} className="grid gap-4 rounded-xl bg-[#0b0b0b] p-5 sm:grid-cols-[56px_1fr]">
                                    <span className="text-sm text-[#707070]">{item.step}</span>
                                    <div>
                                        <h3 className="text-lg font-medium">{item.title}</h3>
                                        <p className="mt-2 text-sm leading-6 text-[#9a9a9a]">{item.description}</p>
                                    </div>
                                </article>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="px-6 py-14 sm:px-10 lg:px-20">
                    <div className="overflow-hidden rounded-xl bg-[#0b0b0b]">
                        <div className="grid grid-cols-3 border-b border-white/10 px-4 py-4 text-sm text-[#8a8a8a] sm:px-6">
                            <span>Capability</span>
                            <span>Self-serve</span>
                            <span>Enterprise</span>
                        </div>
                        {comparison.map(([capability, selfServe, enterprise]) => (
                            <div key={capability} className="grid grid-cols-3 gap-3 px-4 py-4 text-sm sm:px-6">
                                <span className="text-white">{capability}</span>
                                <span className="text-[#8f8f8f]">{selfServe}</span>
                                <span className="text-[#d9d9d9]">{enterprise}</span>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="px-6 py-14 sm:px-10 lg:px-20">
                    <div className="rounded-xl bg-white p-8 text-black sm:p-10">
                        <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
                            <div>
                                <h2 className="text-3xl font-medium tracking-[-0.04em]">Bring Nap to your engineering team.</h2>
                                <p className="mt-3 max-w-2xl text-sm leading-7 text-black/65">
                                    Tell us your team size, repositories, security needs, and billing setup. We will help shape a rollout that fits your workflow instead of forcing a generic AI tool into it.
                                </p>
                            </div>
                            <a href="mailto:support@nap-code.com?subject=Nap%20Enterprise%20Rollout" className="inline-flex items-center justify-center gap-2 rounded-full bg-black px-5 py-2.5 text-sm font-medium text-white transition hover:bg-black/80">
                                Talk to Nap
                                <Icon name="arrow" />
                            </a>
                        </div>
                    </div>
                </section>

                <Trust />
                <FAQ />
            </main>

            <Footer />
        </div>
    );
}
