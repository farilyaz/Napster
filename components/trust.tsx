"use client";

import { assetPath } from "@/lib/assets";
import Image from "next/image";
import { Funnel_Sans } from "next/font/google";
import { useEffect, useRef, useState } from "react";

const trustCards = [
    {
        title: "WE SPUN OFF 12 PARALLEL AGENTS AND NAP REFACTORED ALL OUR CODEBASE IN 3 HOURS",
        image: "/t1.webp",
        imageAlt: "Supamemory team testimonial background",
        logo: "/supamemory.png",
        logoAlt: "Supamemory logo",
    },
    {
        title: "AT ZETA, ITS IMPORTANT FOR US TO FIND BUGS AND FLAWS BEFORE WE DEPLOY. NOW ITS ENTIRELY HANDLED BY NAP",
        image: "/t2.webp",
        imageAlt: "Zeta security review testimonial background",
        logo: "/logos/55.png",
        logoAlt: "Zeta logo",
        logoWhite: true,
        logoPosition: "bottom",
        logoClassName: "h-5",
        logoAlign: "self-start",
    },
    {
        title: "END TO END INTEGRATION MATTER FOR OUR BUSINESS AND NAP IS GREAT FOR THAT",
        image: "/t3.webp",
        imageAlt: "Delhivery integration testimonial background",
        logo: "/logos/3.png",
        logoAlt: "Delhivery logo",
        logoWhite: true,
        logoClassName: "h-5",
        alignBottom: true,
    },
    {
        title: "DEVELOPING & UPGRADING HARDWARE CODE FASTER USING NAP",
        image: "/cpplus-office.webp",
        imageAlt: "CP Plus office testimonial background",
        logo: "/cpplus-logo.png",
        logoAlt: "CP Plus logo",
        logoWhite: true,
        logoClassName: "h-5",
        logoPosition: "bottom",
        logoAlign: "self-start",
    },
];

const funnelSans = Funnel_Sans({
    subsets: ["latin"],
    weight: ["700", "800"],
    display: "swap",
    preload: false,
});

export default function Trust() {
    const [activeIndex, setActiveIndex] = useState(0);
    const [isTransitioning, setIsTransitioning] = useState(true);
    const [cardStep, setCardStep] = useState(0);
    const viewportRef = useRef<HTMLDivElement | null>(null);
    const carouselCards = [...trustCards, ...trustCards.slice(0, 3)];
    const visibleCards = 3;
    const gap = 12;

    useEffect(() => {
        const timer = window.setInterval(() => {
            setIsTransitioning(true);
            setActiveIndex((index) => index + 1);
        }, 5000);

        return () => window.clearInterval(timer);
    }, []);

    useEffect(() => {
        if (activeIndex !== trustCards.length) return;

        const resetTimer = window.setTimeout(() => {
            setIsTransitioning(false);
            setActiveIndex(0);
            window.requestAnimationFrame(() => {
                window.requestAnimationFrame(() => setIsTransitioning(true));
            });
        }, 720);

        return () => window.clearTimeout(resetTimer);
    }, [activeIndex]);

    useEffect(() => {
        const updateCardStep = () => {
            const viewportWidth = viewportRef.current?.clientWidth || 0;
            if (!viewportWidth) return;

            const cardWidth = (viewportWidth - gap * (visibleCards - 1)) / visibleCards;
            setCardStep(cardWidth + gap);
        };

        updateCardStep();
        window.addEventListener("resize", updateCardStep, { passive: true });

        return () => window.removeEventListener("resize", updateCardStep);
    }, [gap]);

    return (
        <div className="render-later w-full flex flex-col items-left justify-center gap-6 site-x-padding py-20 sm:gap-10 lg:gap-15 lg:py-20">
            <h2 className="text-2xl font-semibold leading-tight tracking-[-0.02em] sm:text-4xl"><span className="text-[#3D3D3D]">Teams.</span> Shipping already.</h2>
            <div ref={viewportRef} className="relative w-full overflow-hidden">
                <div
                    className={`flex gap-3 ${isTransitioning ? "transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]" : ""}`}
                    style={{ transform: `translateX(-${activeIndex * cardStep}px)` }}
                >
                    {carouselCards.map((card, index) => (
                        <div
                            key={`${card.title}-${index}`}
                            className="relative min-h-[320px] shrink-0 overflow-hidden rounded-lg bg-[#111111] sm:min-h-[420px]"
                            style={{ flexBasis: `calc((100% - ${(visibleCards - 1) * gap}px) / ${visibleCards})` }}
                        >
                            <Image
                                src={assetPath(card.image)}
                                alt={card.imageAlt}
                                fill
                                sizes="(min-width: 1024px) calc((100vw - 184px) / 3), (min-width: 640px) calc(100vw - 160px), calc(100vw - 40px)"
                                priority={index === 0}
                                className="object-cover"
                            />
                            <div className="absolute inset-0 bg-black/35" aria-hidden="true" />
                            <div className={`absolute inset-0 flex flex-col p-5 sm:p-6 ${card.logo ? "justify-between" : card.alignBottom ? "justify-end" : "justify-start"}`}>
                                {card.logo && card.logoPosition !== "bottom" ? (
                                    <Image src={assetPath(card.logo)} alt={card.logoAlt} width={120} height={40} loading="lazy" className={`${card.logoAlign || "self-end"} ${card.logoClassName || "h-7"} w-auto object-contain ${card.logoWhite ? "brightness-0 invert grayscale" : ""}`} />
                                ) : null}
                                <h3 className={`${funnelSans.className} max-w-sm text-xl font-extrabold leading-tight tracking-[-0.04em] text-white sm:text-2xl`}>
                                    {card.title}
                                </h3>
                                {card.logo && card.logoPosition === "bottom" ? (
                                    <Image src={assetPath(card.logo)} alt={card.logoAlt} width={120} height={40} loading="lazy" className={`${card.logoAlign || "self-end"} ${card.logoClassName || "h-7"} w-auto object-contain ${card.logoWhite ? "brightness-0 invert grayscale" : ""}`} />
                                ) : null}
                                {!card.logo ? <span aria-hidden="true" /> : null}
                            </div>
                        </div>
                    ))}
                </div>

                <div className="absolute bottom-5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2">
                    {trustCards.map((card, index) => (
                        <button
                            key={`${card.title}-dot`}
                            type="button"
                            onClick={() => {
                                setIsTransitioning(true);
                                setActiveIndex(index);
                            }}
                            className={`h-1.5 rounded-full transition-all duration-300 ${
                                activeIndex % trustCards.length === index ? "w-8 bg-white" : "w-1.5 bg-white/40 hover:bg-white/70"
                            }`}
                            aria-label={`Show testimonial ${index + 1}`}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}
