"use client";

import type { ContentPage } from "@/lib/content-pages";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function ResearchGallery({ papers }: { papers: ContentPage[] }) {
    const [activeIndex, setActiveIndex] = useState(0);

    useEffect(() => {
        const timer = window.setInterval(() => {
            setActiveIndex((current) => (current + 1) % papers.length);
        }, 5000);

        return () => window.clearInterval(timer);
    }, [papers.length]);

    return (
        <section className="hidden pt-14 sm:block">
            <div className="flex h-[520px] w-full gap-3 overflow-hidden max-lg:h-auto max-lg:flex-col">
                {papers.map((paper, index) => {
                    const active = index === activeIndex;

                    return (
                        <Link
                            key={paper.href}
                            href={paper.href}
                            onMouseEnter={() => setActiveIndex(index)}
                            className={[
                                "group relative min-h-[340px] overflow-hidden rounded-xl bg-[#111] transition-[flex,opacity,filter] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] max-lg:min-h-[300px]",
                                active ? "flex-[5] opacity-100" : "flex-[1.25] opacity-65 hover:opacity-90",
                            ].join(" ")}
                        >
                            <Image
                                src={paper.image}
                                alt={paper.title}
                                fill
                                sizes={active ? "(min-width: 1024px) 58vw, calc(100vw - 40px)" : "(min-width: 1024px) 16vw, calc(100vw - 40px)"}
                                priority={index === 0}
                                className="object-cover object-center transition duration-700 group-hover:scale-[1.02]"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                            <div
                                className={[
                                    "absolute inset-0 flex flex-col justify-end p-6 transition duration-500 sm:p-8",
                                    active ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0 max-lg:opacity-100",
                                ].join(" ")}
                            >
                                <h2
                                    className="mt-3 max-w-2xl text-3xl font-black uppercase leading-[0.94] tracking-[-0.065em] text-white sm:text-5xl"
                                    style={{ fontFamily: 'Futura, "Futura PT", "Trebuchet MS", sans-serif' }}
                                >
                                    {paper.title}
                                </h2>
                                <p className="mt-4 max-w-2xl text-sm leading-6 text-[#c8c8c8]">{paper.summary}</p>
                            </div>
                        </Link>
                    );
                })}
            </div>
        </section>
    );
}
