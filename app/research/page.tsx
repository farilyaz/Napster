import { assetPath } from "@/lib/assets";
import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import { contentPages } from "@/lib/content-pages";
import Image from "next/image";
import Link from "next/link";

const researchPapers = [
    { ...contentPages["orchestration-systems"], pdfHref: "/r1.pdf" },
    { ...contentPages["research-graphic-memory"], pdfHref: "/r2.pdf" },
];
const featuredResearch = researchPapers[0];
const researchArticles = researchPapers.slice(1);

export default function Research() {
    return (
        <div className="flex min-h-screen flex-col bg-black text-white">
            <Navbar />
            <main className="flex w-full flex-col items-center justify-center gap-10 px-20 py-20">
                <h1 className="w-full pb-15 text-left text-4xl font-medium">Research</h1>

                <section className="flex w-full flex-col gap-7 text-left">
                    <p className="text-sm text-[#B8B8B8]">{featuredResearch.date}</p>
                    <Link href={featuredResearch.pdfHref} target="_blank" rel="noopener noreferrer" className="w-max max-w-full transition hover:text-[#d9d9d9]">
                        <h2 className="text-3xl">{featuredResearch.title}</h2>
                    </Link>
                    <div className="flex gap-5">
                        <Link href={featuredResearch.pdfHref} target="_blank" rel="noopener noreferrer" className="block w-[350px] shrink-0 overflow-hidden rounded-lg border border-white/15">
                            <Image src={featuredResearch.image} alt={featuredResearch.title} width={700} height={350} className="aspect-[2/1] w-full object-cover object-center" />
                        </Link>
                        <div className="flex max-w-2xl flex-col gap-3">
                            <p className="text-sm leading-7 text-[#B8B8B8]">{featuredResearch.summary}</p>
                            <Link href={featuredResearch.pdfHref} target="_blank" rel="noopener noreferrer" className="mt-6 flex items-center gap-2 text-sm text-[#B8B8B8] hover:text-white">
                                Read research paper
                                <Image src={assetPath("/icons/arrow.png")} alt="" width={10} height={10} className="h-4 w-auto" />
                            </Link>
                        </div>
                    </div>
                </section>

                <section className="flex w-full flex-col gap-10 pt-6 text-left">
                    {researchArticles.map((article) => (
                        <div key={article.href} className="flex gap-5">
                            <Link href={article.pdfHref} target="_blank" rel="noopener noreferrer" className="block w-[350px] shrink-0 overflow-hidden rounded-lg border border-white/15">
                                <Image src={article.image} alt={article.title} width={700} height={350} className="aspect-[2/1] w-full object-cover object-center" />
                            </Link>
                            <div className="flex max-w-2xl flex-col gap-3">
                                <p className="text-sm text-[#B8B8B8]">{article.date}</p>
                                <Link href={article.pdfHref} target="_blank" rel="noopener noreferrer" className="transition hover:text-[#d9d9d9]">
                                    <h2 className="text-xl">{article.title}</h2>
                                </Link>
                                <p className="text-sm leading-7 text-[#B8B8B8]">{article.summary}</p>
                                <Link href={article.pdfHref} target="_blank" rel="noopener noreferrer" className="mt-4 flex items-center gap-2 text-sm text-[#B8B8B8] hover:text-white">
                                    Read research paper
                                    <Image src={assetPath("/icons/arrow.png")} alt="" width={10} height={10} className="h-4 w-auto" />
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
