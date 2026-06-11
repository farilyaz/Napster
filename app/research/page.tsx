import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import ResearchGallery from "@/components/researchGallery";
import { contentPages } from "@/lib/content-pages";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

const researchPapers = [
    { ...contentPages["security-risks"], pdfHref: "/r1.pdf" },
    { ...contentPages["memory-context"], pdfHref: "/r2.pdf" },
    contentPages["agent-reliability"],
    contentPages["secure-review-loops"],
];

export const metadata: Metadata = pageMetadata({
    title: "Research",
    description: "Read Nap Code research notes on security risks, memory, context, agentic orchestration, and AI coding workflows.",
    path: "/research",
});

export default function Research() {
    return (
        <div className="flex min-h-screen flex-col bg-black text-white">
            <Navbar />
            <main className="w-full px-6 py-30 sm:px-10 lg:px-20">
                <section className="mx-auto w-full">
                    <h1 className="text-left text-3xl font-bold leading-tight tracking-[-0.02em] sm:text-5xl">
                        <span className="text-[#3D3D3D]">Frontier.</span>{" "}
                        <span className="text-white">Research.</span>
                    </h1>
                    <p className="mt-5 max-w-2xl text-sm leading-6 text-[#9a9a9a]">
                        Research notes from Nap on secure coding agents, anti-slop engineering, and how AI systems should behave inside real production codebases.
                    </p>
                </section>

                <ResearchGallery papers={researchPapers} />

                <section className="pt-18">
                    <h2 className="text-2xl font-black tracking-[-0.03em] sm:text-3xl">
                        <span className="text-[#3D3D3D]">Check</span>{" "}
                        <span className="text-white">Them</span>{" "}
                        <span className="text-[#3D3D3D]">Out</span>
                    </h2>
                </section>

                <section className="flex w-full flex-col pt-8 text-left">
                    {researchPapers.map((article, index) => (
                        <div
                            key={article.href}
                            className={`flex flex-col gap-5 py-6 md:flex-row md:items-center md:justify-between ${index > 0 ? "border-t border-[#343434]" : ""}`}
                        >
                            <div className="flex max-w-3xl flex-col gap-2">
                                <p className="text-sm text-[#B8B8B8]">{article.date}</p>
                                <Link href={article.href} rel="noopener noreferrer" className="transition text-[#e0e0e0] hover:text-white">
                                    <h2 className="text-xl font-semibold sm:text-2xl">{article.title}</h2>
                                </Link>
                                <p className="text-sm leading-6 text-[#B8B8B8]">{article.summary}</p>
                            </div>
                            <Link href={article.pdfHref || article.href} target={article.pdfHref ? "_blank" : undefined} rel="noopener noreferrer" className="group flex shrink-0 items-center gap-2 text-sm text-[#B8B8B8] transition duration-300 hover:text-white md:justify-end">
                                Read research
                                <Image src={("/icons/arrow-right.png")} alt="Arrow Right" width={10} height={10} className="h-3 w-auto invert opacity-70 transition duration-300 ease-out group-hover:translate-x-1.5 group-hover:opacity-100" />
                            </Link>
                        </div>
                    ))}
                </section>
            </main>
            <Footer />
        </div>
    );
}
