import { contentPages } from "@/lib/content-pages";
import Image from "next/image";
import Link from "next/link";
import { Gasoek_One } from "next/font/google";

const firstPaper = contentPages["security-risks"];
const secondPaper = contentPages["embedded-iot"];
const gasoekOne = Gasoek_One({
    subsets: ["latin"],
    weight: "400",
});

export default function Paper() {
    return (
        <div className="w-full flex flex-col items-center justify-center gap-10 px-5 py-24 sm:px-10 lg:px-20 lg:py-40 ">
            <div className="w-full ">
            
            <h2 className="text-4xl mt-3 font-bold sm:text-4xl -tracking-[0.02em] "><span className="text-[#393939]">The frontier</span> research.</h2>
            </div>

            <div className="grid grid-cols-1 gap-10 w-full sm:grid-cols-1 lg:grid-cols-2">
                <Link href={firstPaper.href} className="group relative min-h-[420px] overflow-hidden rounded-sm bg-[#0b0b0b] sm:min-h-[520px]">
                    <Image src={"/images/re1.png"} alt={firstPaper.title} fill sizes="(min-width: 1024px) 45vw, 90vw" className="object-cover transition duration-500 group-hover:scale-[1.03]" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/10" />
                    <div className="absolute inset-x-0 bottom-0 flex flex-col gap-6 p-6 sm:p-8">
                        <div>
                            <p className="text-sm text-[#B8B8B8]">{firstPaper.date}</p>
                            <h3
                                className="mt-3 max-w-xl text-4xl font-black uppercase leading-[0.92] tracking-[-0.07em] text-white sm:text-6xl"
                                style={{ fontFamily: 'Futura, "Futura PT", "Trebuchet MS", sans-serif' }}
                            >
                                {firstPaper.title}
                            </h3>
                        </div>
                        <span className="inline-flex w-max items-center rounded-full bg-white px-5 py-2 text-sm font-medium text-black transition group-hover:bg-[#d9d9d9]">
                            Read research
                        </span>
                    </div>
                </Link>
                <Link href={secondPaper.href} className="group relative min-h-[420px] overflow-hidden rounded-sm bg-[#0b0b0b] sm:min-h-[520px]">
                    <Image src={"/images/re2.png"} alt={secondPaper.title} fill sizes="(min-width: 1024px) 45vw, 90vw" className="object-cover transition duration-500 group-hover:scale-[1.03]" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/10" />
                    <div className="absolute inset-x-0 bottom-0 flex flex-col gap-6 p-6 sm:p-8">
                        <div>
                            <p className="text-sm text-[#B8B8B8]">{secondPaper.date}</p>
                            <h3 className={`${gasoekOne.className} mt-3 max-w-xl text-4xl uppercase leading-[0.95] tracking-[-0.04em] text-white sm:text-6xl`}>
                                {secondPaper.title}
                            </h3>
                        </div>
                        <span className="inline-flex w-max items-center rounded-full bg-white px-5 py-2 text-sm font-medium text-black transition group-hover:bg-[#d9d9d9]">
                            Read research
                        </span>
                    </div>
                </Link>
                
        
            </div>
        </div>
    );
}
