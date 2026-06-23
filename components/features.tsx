import { assetPath } from "@/lib/assets";
import Image from "next/image";
import Link from "next/link";

const features = [
    {
        title: "Security-first coding sessions.",
        description:
            "Nap treats auth, payments, database policies, secrets, and production routes as sensitive surfaces. It inspects first, explains the risk, and keeps patches small enough for a human to trust.",
        image: "/images/feature.webp",
        imageAlt: "Nap security workflow preview",
    },
    {
        title: "Context that stays with the task.",
        description:
            "Large codebases punish shallow context. Nap keeps the goal, boundaries, touched files, and verification path close while it works, so the final diff still matches what you actually asked for.",
        image: "/images/feature.webp",
        imageAlt: "Nap memory and context research preview",
        reverse: true,
    },
    {
        title: "Parallel agents without chaos.",
        description:
            "Split work into focused lanes for UI, APIs, reviews, tests, and security passes. Nap keeps each lane understandable instead of turning parallel work into a pile of conflicting edits.",
        image: "/images/feature.webp",
        imageAlt: "Parallel agents in terminal panes",
    },
    {
        title: "Anti-slop reviews before shipping.",
        description:
            "Nap looks for fake data, broad rewrites, missing checks, unclear state, and risky generated code. The goal is not more output. The goal is cleaner code you can explain.",
        image: "/images/feature.webp",
        imageAlt: "Nap evaluation and review preview",
        reverse: true,
    },
];

const featureCallouts = [
    {
        afterIndex: 1,
        title: "The best frontier models",
        description: "Nap provides frontier models of OpenAI, Anthropic, XAI and Moonshot with some fine tuned.",
        logos: Array.from({ length: 8 }, (_, index) => `/ai-logos/${index + 1}.svg`),
        boxLayout: "grid grid-cols-4 sm:grid-cols-8",
        containerLayout: "lg:grid-cols-[minmax(0,1fr)_minmax(340px,0.95fr)]",
    },
    {
        afterIndex: 3,
        title: "Run anywhere you want",
        description: "/security scans and identifies all the potential vulnerabilities and fix it",
        logos: Array.from({ length: 7 }, (_, index) => `/terminal-logos/${index + 1}.svg`),
        boxLayout: "grid grid-cols-4 sm:grid-cols-7",
        containerLayout: "lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.8fr)]",
    },
];

export default function Features() {
    return (
        <section className="render-later w-full site-x-padding pb-10 pt-24 sm:py-24 lg:py-20">
            <div className="mb-6 max-w-3xl sm:mb-10">
                <h2 className="text-2xl font-semibold leading-tight tracking-[-0.02em] text-white sm:text-4xl">
                    <span className="text-[#3D3D3D]">Nap.</span>{" "}
                    <span className="text-white">Command.</span>
                </h2>
            </div>

            <div className="grid gap-5">
                {features.map((feature, index) => {
                    const callout = featureCallouts.find((item) => item.afterIndex === index);

                    return (
                        <div key={feature.title} className="grid gap-5">
                            <div className="grid overflow-hidden rounded-lg bg-[#1A1A1A] lg:grid-cols-2">
                                <div className={`flex flex-col justify-center p-6 sm:p-10 ${feature.reverse ? "lg:order-2" : ""}`}>
                                    <h3 className="max-w-xl text-lg font-semibold leading-tight tracking-[-0.035em] text-white sm:text-2xl">
                                        {feature.title}
                                    </h3>
                                    <p className="mt-3 max-w-xl text-[11px] leading-5 text-[#b8b8b8] sm:text-xs sm:leading-6">
                                        {feature.description}
                                    </p>
                                </div>

                                <div className={`p-3 w-full ${feature.reverse ? "lg:order-1" : ""}`}>
                                    <Image
                                        src={assetPath(feature.image)}
                                        alt={feature.imageAlt}
                                        width={568}
                                        height={517}
                                        sizes="(min-width: 1024px) 42vw, (min-width: 640px) calc(100vw - 160px), calc(100vw - 40px)"
                                        className="h-auto w-full rounded-lg object-cover"
                                    />
                                </div>
                            </div>

                            {callout ? (
                                <div className={`grid items-center gap-6 rounded-lg bg-[#1A1A1A] p-6 sm:p-8 ${callout.containerLayout}`}>
                                    <div>
                                        <h3 className="text-base font-semibold tracking-[-0.03em] text-white sm:text-xl">
                                            {callout.title}
                                        </h3>
                                        <p className="mt-2 max-w-xl text-[11px] leading-5 text-[#b8b8b8] sm:text-xs sm:leading-6">
                                            {callout.description}
                                        </p>
                                    </div>
                                    <div className={`${callout.boxLayout} gap-3`}>
                                        {callout.logos.map((logo, logoIndex) => (
                                            <div key={`${callout.title}-${logo}`} className="flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-[#181818]">
                                                <Image
                                                    src={assetPath(logo)}
                                                    alt={`${callout.title} logo ${logoIndex + 1}`}
                                                    width={36}
                                                    height={36}
                                                    loading="lazy"
                                                    className="h-full w-full object-cover"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ) : null}
                        </div>
                    );
                })}
            </div>
            <p className="mt-6 text-xs leading-5 text-[#6B6B6B] sm:text-sm">
                For more detailed analysis and understanding about features and commands, refer to{" "}
                <Link href="/docs" className="text-[#E5E5E5] underline underline-offset-2 transition hover:text-white">
                    docs
                </Link>
                .
            </p>
        </section>
    );
}
