import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import { assetPath } from "@/lib/assets";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = pageMetadata({
    title: "Benchmarks",
    description: "Nap Code benchmark notes for security review, Terminal Bench 2.0 style terminal tasks, open-source repo testing, and anti-slop coding agent evaluation.",
    path: "/benchmarks",
    image: assetPath("/images/bench.png"),
});

const benchmarkAreas = [
    {
        title: "Security benchmarks",
        description: "Nap is evaluated on whether it can identify risky trust boundaries in authentication, payment verification, organization membership, database policies, and secrets handling.",
    },
    {
        title: "Terminal Bench 2.0 style tasks",
        description: "We look for terminal-native behavior: reading files, running commands, interpreting errors, keeping patches small, and using build output as evidence.",
    },
    {
        title: "Bug finding runs",
        description: "Nap is tested on whether it can explain a bug clearly, show where it appears, describe the risk, and suggest a minimal fix instead of rewriting unrelated code.",
    },
    {
        title: "Open-source repo checks",
        description: "Open-source projects such as X and OpenSandbox-style codebases help test whether Nap can navigate unfamiliar conventions without turning the diff into slop.",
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
    ["Start with a risky slice", "We choose workflows where mistakes matter: auth, payments, database policies, organizations, CLI state, and public API routes."],
    ["Ask for inspection first", "Nap should explain the files, assumptions, and trust boundaries before editing. Good benchmark behavior starts with understanding."],
    ["Patch only the fault line", "A strong agent avoids broad rewrites. The target is the smallest useful fix that a human reviewer can quickly validate."],
    ["Verify and report honestly", "The run ends with commands executed, checks passed, checks skipped, and residual risk. No fake certainty, no theatre."],
];

export default function BenchmarksPage() {
    return (
        <div className="min-h-screen bg-black text-white">
            <Navbar />
            <main className="mx-auto flex w-full max-w-5xl flex-col px-6 py-24 sm:px-10 lg:px-20 lg:py-32">
                <section className="max-w-3xl">
                    <h1 className="text-4xl font-medium tracking-[-0.055em] text-white sm:text-5xl lg:text-6xl">
                        Benchmarks for real coding work.
                    </h1>
                    <p className="mt-6 text-base leading-8 text-[#b8b8b8]">
                        Nap is measured on whether it can work inside real repositories without creating sloppy, hard-to-review changes. The important signal is not just code generation. It is repo understanding, security awareness, terminal discipline, and honest verification.
                    </p>
                    <div className="mt-8 flex flex-wrap gap-3">
                        <Link href="/blogs/findings" className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-[#d9d9d9]">
                            Read findings
                        </Link>
                        <Link href="/research/benchmarks" className="rounded-lg bg-[#141414] px-4 py-2 text-sm font-medium text-[#d7d7d7] transition hover:bg-[#1d1d1d] hover:text-white">
                            Research note
                        </Link>
                    </div>
                </section>

                <section className="mt-20 border-t border-white/10">
                    {benchmarkAreas.map((area) => (
                        <article key={area.title} className="grid gap-3 border-b border-white/10 py-7 lg:grid-cols-[260px_1fr]">
                            <h2 className="text-lg font-medium tracking-[-0.025em] text-white">{area.title}</h2>
                            <p className="text-sm leading-7 text-[#a7a7a7]">{area.description}</p>
                        </article>
                    ))}
                </section>

                <section className="mt-24 grid gap-10 lg:grid-cols-[0.75fr_1.25fr]">
                    <div>
                        <h2 className="text-2xl font-medium tracking-[-0.04em] text-white sm:text-3xl">Security benchmark coverage</h2>
                        <p className="mt-4 text-sm leading-7 text-[#a7a7a7]">
                            Security evals should follow the trust boundary. Nap should inspect both client and server behavior instead of only changing the visible UI.
                        </p>
                    </div>
                    <div className="divide-y divide-white/10 border-y border-white/10">
                        {securityAreas.map((area) => (
                            <p key={area} className="py-4 text-sm leading-7 text-[#d0d0d0]">{area}</p>
                        ))}
                    </div>
                </section>

                <section className="mt-24 grid gap-10 lg:grid-cols-[0.75fr_1.25fr]">
                    <div>
                        <h2 className="text-2xl font-medium tracking-[-0.04em] text-white sm:text-3xl">Terminal Bench 2.0</h2>
                        <p className="mt-4 text-sm leading-7 text-[#a7a7a7]">
                            Terminal Bench 2.0 style tasks reward repo awareness, command discipline, failure recovery, and evidence-based answers. Nap should use the terminal like a careful teammate, not like a demo script.
                        </p>
                    </div>
                    <div className="divide-y divide-white/10 border-y border-white/10">
                        {terminalBench.map(([label, description]) => (
                            <div key={label} className="grid gap-2 py-4 sm:grid-cols-[190px_1fr]">
                                <p className="text-sm font-medium text-white">{label}</p>
                                <p className="text-sm leading-7 text-[#a7a7a7]">{description}</p>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="mt-24">
                    <h2 className="text-2xl font-medium tracking-[-0.04em] text-white sm:text-3xl">Methodology</h2>
                    <div className="mt-8 divide-y divide-white/10 border-y border-white/10">
                        {methodology.map(([title, description], index) => (
                            <div key={title} className="grid gap-3 py-5 lg:grid-cols-[90px_250px_1fr]">
                                <p className="text-sm text-[#777777]">{String(index + 1).padStart(2, "0")}</p>
                                <h3 className="text-base font-medium text-white">{title}</h3>
                                <p className="text-sm leading-7 text-[#a7a7a7]">{description}</p>
                            </div>
                        ))}
                    </div>
                </section>
            </main>
            <Footer />
        </div>
    );
}
