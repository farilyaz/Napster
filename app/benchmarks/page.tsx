import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import { assetPath } from "@/lib/assets";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

type IconName = "shield" | "terminal" | "bug" | "repo" | "check" | "arrow";

export const metadata: Metadata = pageMetadata({
    title: "Benchmarks",
    description: "Nap Code benchmark notes for security review, Terminal Bench 2.0 style terminal tasks, open-source repo testing, and anti-slop coding agent evaluation.",
    path: "/benchmarks",
    image: assetPath("/images/bench.png"),
});

const benchmarkCards: { title: string; label: string; description: string; icon: IconName }[] = [
    {
        title: "Security benchmarks",
        label: "Auth, billing, RLS",
        description: "Nap is evaluated on whether it can identify risky trust boundaries in authentication, payment verification, organization membership, database policies, and secrets handling.",
        icon: "shield",
    },
    {
        title: "Terminal Bench 2.0 style tasks",
        label: "CLI realism",
        description: "We care about terminal-native behavior: reading files, running commands, interpreting errors, keeping patches small, and using build output as evidence.",
        icon: "terminal",
    },
    {
        title: "Bug finding runs",
        label: "Findings quality",
        description: "Nap is tested on whether it can explain a bug clearly, show where it appears, describe the risk, and suggest a minimal fix instead of rewriting unrelated code.",
        icon: "bug",
    },
    {
        title: "Open-source repo checks",
        label: "Real project context",
        description: "Open-source projects such as X and OpenSandbox-style codebases help test whether Nap can navigate unfamiliar conventions without turning the diff into slop.",
        icon: "repo",
    },
];

const securityAreas = [
    "Login redirects, session handling, OAuth callback state, and email OTP assumptions",
    "Payment order creation, provider signature checks, amount/currency verification, and subscription updates",
    "Supabase RLS policies, organization membership, canonical profiles, and admin-only routes",
    "Token grants, usage ledgers, billing periods, invoices, and duplicate webhook protection",
    "Secrets, environment variables, external callbacks, storage buckets, and public asset exposure",
];

const terminalBench = [
    ["Repository navigation", "Can Nap find the right files without being spoon-fed every path?"],
    ["Command discipline", "Does it run useful commands and avoid destructive ones unless explicitly asked?"],
    ["Patch quality", "Is the change small, reviewable, and connected to the actual failure?"],
    ["Evidence", "Does the final answer reflect build output, test results, or the exact check that was run?"],
    ["Recovery", "When a command fails, does Nap inspect the failure and continue intelligently?"],
];

const methodology = [
    {
        step: "01",
        title: "Start with a risky slice",
        description: "We choose workflows where mistakes matter: auth, payments, database policies, organizations, CLI state, and public API routes.",
    },
    {
        step: "02",
        title: "Ask for inspection first",
        description: "Nap should explain the files, assumptions, and trust boundaries before editing. Good benchmark behavior starts with understanding.",
    },
    {
        step: "03",
        title: "Patch only the fault line",
        description: "A strong agent avoids broad rewrites. The target is the smallest useful fix that a human reviewer can quickly validate.",
    },
    {
        step: "04",
        title: "Verify and report honestly",
        description: "The run ends with commands executed, checks passed, checks skipped, and residual risk. No fake certainty, no theatre.",
    },
];

function Icon({ name }: { name: IconName }) {
    const className = "h-5 w-5";

    if (name === "shield") {
        return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M12 3.5 19 6v5.5c0 4.1-2.8 7.6-7 9-4.2-1.4-7-4.9-7-9V6Z" /><path d="m9 12 2 2 4-4" /></svg>;
    }

    if (name === "terminal") {
        return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2" /><path d="m7 9 3 3-3 3" /><path d="M13 15h4" /></svg>;
    }

    if (name === "bug") {
        return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 8.5a4 4 0 0 1 8 0V11H8Z" /><path d="M7 11h10v3.5a5 5 0 0 1-10 0Z" /><path d="M5 13H3" /><path d="M21 13h-2" /><path d="M6 18l-2 2" /><path d="M18 18l2 2" /><path d="M9 4 7.5 2.5" /><path d="M15 4l1.5-1.5" /></svg>;
    }

    if (name === "repo") {
        return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 4.5h8l4 4v11H6Z" /><path d="M14 4.5v4h4" /><path d="M9 13h6" /><path d="M9 16h4" /></svg>;
    }

    if (name === "check") {
        return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4 4L19 6.5" /></svg>;
    }

    return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></svg>;
}

export default function BenchmarksPage() {
    return (
        <div className="min-h-screen bg-black text-white">
            <Navbar />
            <main className="mx-auto flex w-full max-w-7xl flex-col gap-24 px-6 py-28 sm:px-10 lg:px-20 lg:py-36">
                <section className="grid items-end gap-12 lg:grid-cols-[1.1fr_0.9fr]">
                    <div>
                        <p className="text-sm text-[#8a8a8a]">Benchmarks</p>
                        <h1 className="mt-5 max-w-4xl text-5xl font-medium tracking-[-0.065em] text-white sm:text-6xl lg:text-7xl">
                            Measuring whether Nap can work safely inside real codebases.
                        </h1>
                        <p className="mt-7 max-w-2xl text-base leading-8 text-[#b8b8b8]">
                            Benchmarks should not only ask whether an agent can generate code. For Nap, the harder question is whether it can inspect a repo, find risky logic, patch carefully, run terminal checks, and explain what still needs human review.
                        </p>
                        <div className="mt-9 flex flex-wrap gap-3">
                            <Link href="/blogs/findings" className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-medium text-black transition hover:bg-[#d9d9d9]">
                                Read findings
                                <Icon name="arrow" />
                            </Link>
                            <Link href="/research/benchmarks" className="inline-flex items-center gap-2 rounded-xl bg-[#121212] px-5 py-3 text-sm font-medium text-[#d7d7d7] transition hover:bg-[#1d1d1d] hover:text-white">
                                Research note
                                <Icon name="arrow" />
                            </Link>
                        </div>
                    </div>
                    <div className="overflow-hidden rounded-2xl bg-[#0b0b0b] p-3">
                        <Image src={assetPath("/images/bench.png")} alt="Nap benchmark visual" width={900} height={600} className="aspect-[1.35/1] w-full rounded-xl object-cover" priority />
                    </div>
                </section>

                <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    {benchmarkCards.map((card) => (
                        <article key={card.title} className="rounded-xl bg-[#0b0b0b] p-6">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#171717] text-white">
                                <Icon name={card.icon} />
                            </div>
                            <p className="mt-6 text-xs uppercase tracking-[0.18em] text-[#777777]">{card.label}</p>
                            <h2 className="mt-3 text-xl font-medium tracking-[-0.035em] text-white">{card.title}</h2>
                            <p className="mt-4 text-sm leading-7 text-[#9f9f9f]">{card.description}</p>
                        </article>
                    ))}
                </section>

                <section className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
                    <div>
                        <p className="text-sm text-[#8a8a8a]">Security benchmark coverage</p>
                        <h2 className="mt-4 text-3xl font-medium tracking-[-0.05em] text-white sm:text-4xl">Security evals should follow the trust boundary.</h2>
                        <p className="mt-5 text-sm leading-7 text-[#b8b8b8]">
                            Nap is evaluated on whether it can slow down around sensitive systems. A good result means it can name the boundary, inspect both client and server behavior, and avoid patching only the visible UI while leaving the actual risk untouched.
                        </p>
                    </div>
                    <div className="space-y-3">
                        {securityAreas.map((area) => (
                            <div key={area} className="flex gap-4 rounded-xl bg-[#0b0b0b] p-4 text-sm leading-7 text-[#d0d0d0]">
                                <span className="mt-1 text-white"><Icon name="check" /></span>
                                <p>{area}</p>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="rounded-2xl bg-[#0b0b0b] p-6 sm:p-8 lg:p-10">
                    <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr]">
                        <div>
                            <p className="text-sm text-[#8a8a8a]">Terminal Bench 2.0</p>
                            <h2 className="mt-4 text-3xl font-medium tracking-[-0.05em] text-white sm:text-4xl">Terminal benchmarks should feel like real work.</h2>
                            <p className="mt-5 text-sm leading-7 text-[#b8b8b8]">
                                Terminal Bench 2.0 style tasks are useful because they reward repo awareness, command discipline, failure recovery, and evidence-based answers. Nap should not just produce a patch; it should use the terminal like a careful teammate.
                            </p>
                        </div>
                        <div className="overflow-hidden rounded-xl bg-black">
                            {terminalBench.map(([label, description]) => (
                                <div key={label} className="grid gap-2 border-b border-white/10 p-4 last:border-b-0 sm:grid-cols-[190px_1fr]">
                                    <p className="text-sm font-medium text-white">{label}</p>
                                    <p className="text-sm leading-7 text-[#9f9f9f]">{description}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                <section>
                    <div className="max-w-3xl">
                        <p className="text-sm text-[#8a8a8a]">Methodology</p>
                        <h2 className="mt-4 text-3xl font-medium tracking-[-0.05em] text-white sm:text-4xl">How we turn benchmark runs into useful engineering signal.</h2>
                    </div>
                    <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                        {methodology.map((item) => (
                            <article key={item.step} className="rounded-xl bg-[#0b0b0b] p-6">
                                <p className="text-sm text-[#777777]">{item.step}</p>
                                <h3 className="mt-5 text-xl font-medium tracking-[-0.035em] text-white">{item.title}</h3>
                                <p className="mt-4 text-sm leading-7 text-[#9f9f9f]">{item.description}</p>
                            </article>
                        ))}
                    </div>
                </section>
            </main>
            <Footer />
        </div>
    );
}
