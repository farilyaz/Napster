import { assetPath } from "@/lib/assets";
import Image from "next/image";

const features = [
    {
        title: "Security-first coding sessions.",
        description:
            "Nap treats auth, payments, database policies, secrets, and production routes as sensitive surfaces. It inspects first, explains the risk, and keeps patches small enough for a human to trust.",
        image: "/images/a1.svg",
        imageAlt: "Nap security workflow preview",
    },
    {
        title: "Context that stays with the task.",
        description:
            "Large codebases punish shallow context. Nap keeps the goal, boundaries, touched files, and verification path close while it works, so the final diff still matches what you actually asked for.",
        image: "/images/re2.png",
        imageAlt: "Nap memory and context research preview",
        reverse: true,
    },
    {
        title: "Parallel agents without chaos.",
        description:
            "Split work into focused lanes for UI, APIs, reviews, tests, and security passes. Nap keeps each lane understandable instead of turning parallel work into a pile of conflicting edits.",
        image: "/images/tmux-swarm.webp",
        imageAlt: "Parallel agents in terminal panes",
    },
    {
        title: "Anti-slop reviews before shipping.",
        description:
            "Nap looks for fake data, broad rewrites, missing checks, unclear state, and risky generated code. The goal is not more output. The goal is cleaner code you can explain.",
        image: "/images/evals.webp",
        imageAlt: "Nap evaluation and review preview",
        reverse: true,
    },
];

export default function Features() {
    return (
        <section className="w-full px-5 py-24 sm:px-10 lg:px-20 lg:py-32">
            <div className="mb-12 max-w-3xl">
                <h2 className="text-3xl font-bold tracking-[-0.04em] text-white sm:text-5xl">
                    <span className="text-[#3D3D3D]">Built for</span> real codebases.
                </h2>
                <p className="mt-4 text-sm leading-6 text-[#9a9a9a]">
                    Nap is designed for the messy parts of engineering: security-sensitive files, scattered context, parallel work, and code that needs to stay reviewable after the agent is done.
                </p>
            </div>

            <div className="grid gap-4">
                {features.map((feature) => (
                    <div key={feature.title} className="grid overflow-hidden rounded-2xl bg-[#101010] lg:grid-cols-2">
                        <div className={`flex min-h-[300px] flex-col justify-center p-6 sm:p-10 lg:min-h-[420px] ${feature.reverse ? "lg:order-2" : ""}`}>
                            <p className="mb-4 text-xs font-medium uppercase tracking-[0.18em] text-[#6f6f6f]">Feature</p>
                            <h3 className="max-w-xl text-2xl font-semibold leading-tight tracking-[-0.035em] text-white sm:text-4xl">
                                {feature.title}
                            </h3>
                            <p className="mt-5 max-w-xl text-sm leading-7 text-[#b8b8b8]">
                                {feature.description}
                            </p>
                        </div>

                        <div className={`relative min-h-[260px] bg-[#181818] sm:min-h-[360px] lg:min-h-[420px] ${feature.reverse ? "lg:order-1" : ""}`}>
                            <Image
                                src={assetPath(feature.image)}
                                alt={feature.imageAlt}
                                fill
                                sizes="(min-width: 1024px) 50vw, 100vw"
                                className="object-cover"
                            />
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
}
