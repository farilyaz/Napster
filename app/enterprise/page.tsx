import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import Link from "next/link";

const pillars = [
    {
        title: "Security-first agent workflows",
        description: "Bring Nap into sensitive codebases with workflows designed around authentication, APIs, payments, secrets, and production-grade review habits.",
    },
    {
        title: "Governed team usage",
        description: "Give teams room to move quickly while keeping approvals, review expectations, and high-risk areas visible before code reaches production.",
    },
    {
        title: "Custom rollout support",
        description: "Work with Nap to onboard teams, document project rules, standardize usage patterns, and adapt the CLI workflow to your engineering culture.",
    },
];

const features = [
    "Custom usage and seat planning",
    "Security-focused onboarding",
    "Team workflow design",
    "Approval and governance guidance",
    "Private support channel",
    "Rollout help for production codebases",
    "Project rules and anti-slop standards",
    "Priority roadmap conversations",
];

const useCases = [
    {
        label: "Product engineering",
        body: "Help developers ship features faster while preserving project conventions, tests, and review quality.",
    },
    {
        label: "Security teams",
        body: "Use Nap to inspect risky code paths, identify unsafe assumptions, and support better review workflows.",
    },
    {
        label: "Platform teams",
        body: "Standardize how AI coding work happens across repos, environments, and internal tooling.",
    },
];

export default function Enterprise() {
    return (
        <div className="min-h-screen bg-black text-white">
            <Navbar />

            <main className="w-full px-6 py-16 sm:px-10 lg:px-20">
                <section className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
                    <div>
                        <p className="text-sm text-[#8a8a8a]">Enterprise</p>
                        <h1 className="mt-5 max-w-4xl text-5xl font-medium tracking-[-0.06em] sm:text-7xl">
                            Bring secure AI coding workflows to your engineering team.
                        </h1>
                        <p className="mt-6 max-w-3xl text-lg leading-8 text-[#b8b8b8] sm:text-xl sm:leading-9">
                            Nap Enterprise helps teams adopt Nap CLI with stronger governance, security habits, review practices, and rollout support for real production codebases.
                        </p>
                        <div className="mt-8 flex flex-wrap gap-3">
                            <Link href="/login" className="rounded-full bg-white px-6 py-3 text-sm font-medium text-black transition hover:bg-[#d9d9d9]">
                                Start conversation
                            </Link>
                            <Link href="/docs" className="rounded-full border border-white/15 px-6 py-3 text-sm font-medium text-white transition hover:bg-white hover:text-black">
                                Read docs
                            </Link>
                        </div>
                    </div>

                    <div className="rounded-[2rem] border border-white/10 bg-[#0b0b0b] p-6 shadow-[0_30px_120px_rgba(255,255,255,0.06)]">
                        <div className="rounded-[1.5rem] border border-white/10 bg-black p-5 font-mono text-sm leading-7 text-[#d9d9d9]">
                            <p className="text-[#777]">$ nap enterprise audit</p>
                            <p className="mt-4 text-white">Scanning production-critical paths...</p>
                            <p className="text-[#9a9a9a]">✓ auth routes mapped</p>
                            <p className="text-[#9a9a9a]">✓ payment callbacks reviewed</p>
                            <p className="text-[#9a9a9a]">✓ secrets policy checked</p>
                            <p className="text-[#9a9a9a]">✓ risky diffs marked for approval</p>
                            <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.04] p-4 font-sans">
                                <p className="text-sm font-medium text-white">Enterprise guardrail</p>
                                <p className="mt-2 text-sm leading-6 text-[#9a9a9a]">
                                    Move fast where it is safe. Slow down where the code can hurt users, data, or production systems.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="mt-20 grid gap-5 lg:grid-cols-3">
                    {pillars.map((pillar, index) => (
                        <article key={pillar.title} className="rounded-[2rem] border border-white/10 bg-[#0b0b0b] p-7 transition hover:-translate-y-1 hover:border-white/25">
                            <span className="font-mono text-sm text-[#777]">0{index + 1}</span>
                            <h2 className="mt-8 text-2xl font-medium tracking-[-0.03em]">{pillar.title}</h2>
                            <p className="mt-4 text-sm leading-7 text-[#b8b8b8]">{pillar.description}</p>
                        </article>
                    ))}
                </section>

                <section className="mt-20 grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
                    <div className="rounded-[2rem] border border-white/10 bg-white text-black p-8">
                        <h2 className="text-3xl font-medium tracking-[-0.04em]">Built for teams that cannot afford AI slop.</h2>
                        <p className="mt-5 text-base leading-8 text-black/65">
                            Enterprise adoption is not just about giving everyone a faster coding tool. It is about creating a workflow where AI-generated work can be inspected, governed, reviewed, and trusted by the people responsible for production systems.
                        </p>
                        <Link href="/pricing" className="mt-8 inline-flex rounded-full bg-black px-5 py-3 text-sm font-medium text-white transition hover:bg-black/80">
                            Compare plans
                        </Link>
                    </div>

                    <div className="rounded-[2rem] border border-white/10 bg-[#0b0b0b] p-8">
                        <h2 className="text-3xl font-medium tracking-[-0.04em]">Enterprise includes</h2>
                        <div className="mt-6 grid gap-3 sm:grid-cols-2">
                            {features.map((feature) => (
                                <div key={feature} className="flex gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm leading-6 text-[#cfcfcf]">
                                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white text-black">
                                        <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
                                            <path d="M8.2 14.3 3.9 10l1.3-1.3 3 3 6.6-6.6L16.1 6z" />
                                        </svg>
                                    </span>
                                    <span>{feature}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="mt-20">
                    <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div>
                            <p className="text-sm text-[#8a8a8a]">Use cases</p>
                            <h2 className="mt-3 text-4xl font-medium tracking-[-0.05em]">Where enterprise teams use Nap</h2>
                        </div>
                        <p className="max-w-xl text-sm leading-7 text-[#9a9a9a]">
                            Nap is strongest when teams need AI assistance near real code, real constraints, and real review standards.
                        </p>
                    </div>

                    <div className="grid gap-5 lg:grid-cols-3">
                        {useCases.map((item) => (
                            <article key={item.label} className="rounded-[2rem] border border-white/10 bg-[#0b0b0b] p-7">
                                <h3 className="text-xl font-medium">{item.label}</h3>
                                <p className="mt-4 text-sm leading-7 text-[#b8b8b8]">{item.body}</p>
                            </article>
                        ))}
                    </div>
                </section>

                <section className="mt-20 overflow-hidden rounded-[2.5rem] border border-white/10 bg-gradient-to-br from-[#1e1e1e] to-[#050505] p-8 sm:p-12">
                    <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
                        <div>
                            <h2 className="text-4xl font-medium tracking-[-0.05em] sm:text-5xl">Ready to roll out Nap safely?</h2>
                            <p className="mt-5 max-w-3xl text-base leading-8 text-[#b8b8b8]">
                                Start with a focused team, define the rules, choose the risky areas that require review, and build an AI coding workflow your engineering org can actually trust.
                            </p>
                        </div>
                        <Link href="/login" className="inline-flex rounded-full bg-white px-7 py-3 text-sm font-medium text-black transition hover:bg-[#d9d9d9]">
                            Contact enterprise
                        </Link>
                    </div>
                </section>
            </main>

            <Footer />
        </div>
    );
}
