import { assetPath } from "@/lib/assets";
import Image from "next/image";
import { Funnel_Sans } from "next/font/google";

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
];

const funnelSans = Funnel_Sans({
    subsets: ["latin"],
    weight: ["700", "800"],
    display: "swap",
    preload: false,
});

export default function Trust() {
    return (
        <div className="render-later w-full flex flex-col items-left justify-center gap-6 site-x-padding py-20 sm:gap-10 lg:gap-15 lg:py-20">
            <h2 className="text-2xl font-semibold leading-tight tracking-[-0.02em] sm:text-4xl"><span className="text-[#3D3D3D]">Teams.</span> Shipping already.</h2>
            <div className="w-full grid grid-cols-1 gap-3 lg:grid-cols-3">
                {trustCards.map((card) => (
                    <div key={card.title} className="relative min-h-[320px] overflow-hidden rounded-lg bg-[#111111] sm:min-h-[420px]">
                        <Image src={assetPath(card.image)} alt={card.imageAlt} fill sizes="(min-width: 1024px) 30vw, (min-width: 640px) calc(100vw - 160px), calc(100vw - 40px)" className="object-cover" />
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
        </div>
    );
}
