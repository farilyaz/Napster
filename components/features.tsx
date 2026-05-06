"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const features = [
    {
        title: "Multi-Agent Orchestration",
        description:
            "Run multiple napster agents in parallel using tmux",
        image: "/f1.png",
    },
    {
        title: "MCP's",
        description: "Connect MCP's and control them via napster",
        image: "/f2.png",
    },
    {
        title: "Semantic search",
        description: "Code indexing for larger repos with Vector DB",
        image: "/f3.png",
    },
    {
        title: "Security",
        description:
            "Find bugs and underlying security breaches in the codebase",
        image: "/f4.png",
    },
];

const duplicatedFeatures = [...features, ...features];

export default function Features() {
    const [activeIndex, setActiveIndex] = useState(0);
    const [isTransitionEnabled, setIsTransitionEnabled] = useState(true);

    useEffect(() => {
        const intervalId = window.setInterval(() => {
            setActiveIndex((currentIndex) => currentIndex + 1);
        }, 3200);

        return () => window.clearInterval(intervalId);
    }, []);

    useEffect(() => {
        if (activeIndex < features.length) {
            return;
        }

        const resetTimeoutId = window.setTimeout(() => {
            setIsTransitionEnabled(false);
            setActiveIndex(0);

            window.requestAnimationFrame(() => {
                window.requestAnimationFrame(() => {
                    setIsTransitionEnabled(true);
                });
            });
        }, 700);

        return () => window.clearTimeout(resetTimeoutId);
    }, [activeIndex]);

    const visibleDotIndex = activeIndex % features.length;

    return (
        <section id="features" className="mt-10 flex w-full scroll-mt-24 justify-center py-16 sm:py-20 font-ubuntu">
            <div className="w-full flex flex-col justify-center items-center">
                <h2 className="mb-15 w-full px-5 text-left text-lg font-bold text-[#808080] sm:w-5/7 sm:px-0 sm:text-2xl ">
                    <span className="text-[#2F2F2F]">Features.</span> From the
                    developers, to the developers.
                </h2>
                <div className="overflow-hidden px-4 sm:px-6 lg:px-8 w-full ">
                    <div
                        className="flex gap-4 [--cards-per-view:1] sm:[--cards-per-view:3]"
                        style={{
                            transform: `translateX(calc(-${activeIndex} * ((100% + 1rem) / var(--cards-per-view))))`,
                            transition: isTransitionEnabled
                                ? "transform 700ms ease"
                                : "none",
                        }}
                    >
                        {duplicatedFeatures.map((feature, index) => (
                            <article
                                key={`${feature.title}-${index}`}
                                className="shrink-0 overflow-hidden flex flex-col justify-between rounded-xl bg-[#0F0F0F] sm:rounded-xl"
                                style={{ width: "calc((100% - ((var(--cards-per-view) - 1) * 1rem)) / var(--cards-per-view))" }}
                            >
                                <div className="p-5 pb-0 sm:p-6 sm:pb-0">
                                    <h3 className="text-lg font-bold text-[#bababa] sm:text-lg">
                                        {feature.title}
                                    </h3>
                                    <p className="mt-3 text-sm text-[#8F8F8F] sm:text-md">
                                        {feature.description}
                                    </p>
                                </div>
                                <div className="relative mt-4 aspect-[16/10] w-full sm:mt-6 sm:aspect-[7/3]">
                                    <Image
                                        src={feature.image}
                                        alt={feature.title}
                                        fill
                                        sizes="(max-width: 639px) 100vw, (max-width: 1024px) 33vw, 30vw"
                                        className="object-cover object-top-left"
                                        loading="lazy"
                                    />
                                </div>
                            </article>
                        ))}
                    </div>
                </div>
                <div className="mt-6 flex items-center justify-center gap-2">
                    {features.map((feature, index) => (
                        <span
                            key={feature.title}
                            className={`h-2 rounded-xl transition-all duration-300 ${
                                index === visibleDotIndex
                                    ? "w-6 bg-[#7A7A7A]"
                                    : "w-2 bg-[#2A2A2A]"
                            }`}
                            aria-hidden="true"
                        />
                    ))}
                </div>
            </div>
        </section>
    );
}
