import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import { contentPages } from "@/lib/content-pages";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

const researchPapers = [
    { ...contentPages["security-risks"], pdfHref: "/r1.pdf" },
    { ...contentPages["embedded-iot"], pdfHref: "/r2.pdf" },
];

export const metadata: Metadata = pageMetadata({
    title: "Research",
    description: "Read Nap Code research notes on security risks, agentic orchestration, embedded systems, IoT coding, and AI coding workflows.",
    path: "/research",
});

export default function Research() {
    return (
        <div className="flex min-h-screen flex-col bg-black text-white">
            <Navbar />
            <main className="flex w-full flex-col items-center justify-center gap-10 px-5 py-24 sm:px-10 sm:py-30 lg:px-20">
                <h1 className="w-full pb-5 text-left  text-4xl sm:text-5xl">Research</h1>

                

                <section className="flex w-full flex-col gap-15 pt-6 text-left ">
                    {researchPapers.map((article) => (
                        <div key={article.href} className="flex flex-col gap-5 lg:flex-row lg:items-start">
                            <Link href={article.href} rel="noopener noreferrer" className="block w-full overflow-hidden rounded-lg border border-white/15 lg:w-[38vw] lg:max-w-[560px] lg:min-w-[440px] lg:shrink-0">
                                <Image src={article.image} alt={article.title} width={700} height={350} sizes="(min-width: 1280px) 560px, (min-width: 1024px) 38vw, 90vw" className="aspect-[2/1] w-full object-cover object-center" />
                            </Link>
                            <div className="flex flex-col gap-3">
                                <p className="text-sm text-[#B8B8B8]">{article.date}</p>
                                <Link href={article.href} rel="noopener noreferrer" className="transition text-[#e0e0e0] hover:text-white">
                                    <h2 className="text-2xl sm:text-3xl">{article.title}</h2>
                                </Link>
                                <p className="text-sm leading-7 text-[#B8B8B8]">{article.summary}</p>
                                <Link href={article.pdfHref} target="_blank" rel="noopener noreferrer" className="mt-4 flex items-center gap-2 text-sm text-[#B8B8B8] hover:text-white">
                                    Read research paper
                                    <Image src={("/icons/arrow-right.png")} alt="Arrow RIght" width={10} height={10} className="h-3 w-auto invert opacity-70" />
                                </Link>
                            </div>
                        </div>
                    ))}
                </section>
            </main>
            <Footer />
        </div>
    );
}
