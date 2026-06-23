import { contentPages } from "@/lib/content-pages";
import Image from "next/image";
import Link from "next/link";
import { Gasoek_One } from "next/font/google";

const firstPaper = contentPages["security-risks"];
const secondPaper = contentPages["memory-context"];
const gasoekOne = Gasoek_One({
    subsets: ["latin"],
    weight: "400",
    display: "swap",
    preload: false,
});

export default function Paper() {
    return (
        <div className="render-later w-full flex flex-col items-center justify-center gap-6 site-x-padding  pt-8 sm:gap-10 sm:py-20 lg:py-30 ">
            <div className="w-full ">
            
            <h2 className="mt-3 text-2xl font-semibold leading-tight tracking-[-0.02em] sm:text-4xl"><span className="text-[#393939]">The frontier</span> research.</h2>
            </div>

            <div className="grid grid-cols-1 gap-10 w-full sm:grid-cols-1 lg:grid-cols-2">
                <Link href={firstPaper.href} className="group relative min-h-[420px] overflow-hidden rounded-lg bg-[#0b0b0b] sm:min-h-[520px]">
                    <Image src={"/images/re1.webp"} alt={firstPaper.title} fill sizes="(min-width: 1024px) 42vw, (min-width: 640px) calc(100vw - 160px), calc(100vw - 40px)" className="object-cover transition duration-500 group-hover:scale-[1.03]" />
                    <div className="absolute inset-0 flex flex-col justify-between p-6 sm:p-8">
                        <div>
                            <h3
                                className="max-w-xl text-4xl font-black uppercase leading-[0.92] tracking-[-0.07em] text-white sm:text-6xl"
                                style={{ fontFamily: 'Futura, "Futura PT", "Trebuchet MS", sans-serif' }}
                            >
                                {firstPaper.title}
                            </h3>
                            <p className="mt-3 text-sm text-[#B8B8B8]">{firstPaper.date}</p>
                        </div>
                        <span className="inline-flex w-max items-center rounded-full bg-white px-5 py-2 text-sm font-medium text-black">
                            Read research
                        </span>
                    </div>
                </Link>
                <Link href={secondPaper.href} className="group relative min-h-[420px] overflow-hidden rounded-lg bg-[#0b0b0b] sm:min-h-[520px]">
                    <Image src={"/images/re2.webp"} alt={secondPaper.title} fill sizes="(min-width: 1024px) 42vw, (min-width: 640px) calc(100vw - 160px), calc(100vw - 40px)" className="object-cover transition duration-500 group-hover:scale-[1.03]" />
                    <div className="absolute inset-0 flex flex-col justify-between p-6 sm:p-8">
                        <div>
                            <h3 className={`${gasoekOne.className} max-w-xl text-4xl uppercase leading-[0.95] tracking-[-0.02em] text-white sm:text-6xl`}>
                                {secondPaper.title}
                            </h3>
                            <p className="mt-3 text-sm text-[#B8B8B8]">{secondPaper.date}</p>
                        </div>
                        <span className="inline-flex w-max items-center rounded-full bg-white px-5 py-2 text-sm font-medium text-black">
                            Read research
                        </span>
                    </div>
                </Link>
                
        
            </div>
        </div>
    );
}
