import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import { contentPages } from "@/lib/content-pages";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

const researchPapers = [
    { ...contentPages["security-risks"], pdfHref: "/r1.pdf", topic: "Security", focus: "Agentic coding risk, reviewability, and safer production changes" },
    { ...contentPages["embedded-iot"], pdfHref: "/r2.pdf", topic: "Systems", focus: "Embedded, machine, and IoT coding with stronger context" },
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
            <main className="w-full px-6 py-30 sm:px-10 lg:px-20">
                <section className="mx-auto w-full max-w-5xl">
                    <h1 className="text-left text-3xl font-bold leading-tight sm:text-5xl">
                        <span className="text-[#3D3D3D]">Frontier.</span>{" "}
                        <span className="text-white">Research.</span>
                    </h1>
                    <p className="mt-5 max-w-2xl text-sm leading-6 text-[#9a9a9a]">
                        Research notes from Nap on secure coding agents, anti-slop engineering, and how AI systems should behave inside real production codebases.
                    </p>
                </section>

                <section className="mx-auto flex w-full max-w-5xl flex-col gap-6 pt-16 text-left">
                    {researchPapers.map((article) => (
                        <div key={article.href} className="group grid gap-6 rounded-2xl bg-[#181818] p-3 transition duration-300 hover:bg-[#1d1d1d] sm:p-4 lg:grid-cols-[380px_1fr] lg:items-stretch">
                            <Link href={article.href} rel="noopener noreferrer" className="block overflow-hidden rounded-xl bg-black">
                                <Image src={article.image} alt={article.title} width={760} height={380} sizes="(min-width: 1280px) 380px, (min-width: 1024px) 34vw, 90vw" className="aspect-[2/1] w-full object-cover object-center transition duration-500 group-hover:scale-[1.025]" />
                            </Link>
                            <div className="flex min-h-full flex-col px-1 py-1 sm:px-2 lg:py-2">
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-[#7c7c7c]">
                                    <span className="text-[#d6d6d6]">{article.topic}</span>
                                    <span className="h-1 w-1 rounded-full bg-[#4a4a4a]" aria-hidden="true" />
                                    <span>{article.date}</span>
                                </div>
                                <Link href={article.href} rel="noopener noreferrer" className="transition text-[#e0e0e0] hover:text-white">
                                    <h2 className="mt-4 max-w-2xl text-2xl font-semibold leading-tight tracking-[-0.03em] sm:text-3xl">{article.title}</h2>
                                </Link>
                                <p className="mt-4 max-w-2xl text-sm leading-7 text-[#B8B8B8]">{article.summary}</p>
                                <p className="mt-3 max-w-2xl text-sm leading-6 text-[#8d8d8d]">{article.focus}</p>
                                <Link href={article.pdfHref} target="_blank" rel="noopener noreferrer" className="mt-7 inline-flex w-fit items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-[#d9d9d9]">
                                    Read research
                                    <Image src={("/icons/arrow-right.png")} alt="Arrow right" width={10} height={10} className="h-3 w-auto opacity-70" />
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
