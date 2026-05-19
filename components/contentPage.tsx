import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import { ContentPage } from "@/lib/content-pages";
import Image from "next/image";
import Link from "next/link";

export default function ContentPageView({ page }: { page: ContentPage }) {
    return (
        <div className="min-h-screen bg-black text-white">
            <Navbar />
            <main className="px-6 py-14 sm:px-10 lg:px-20">
                <Link href={page.type === "Research" ? "/research" : page.type === "Blog" ? "/blogs" : "/docs"} className="text-sm text-[#979797] transition hover:text-white">
                    Back to {page.type === "Research" ? "research" : page.type === "Blog" ? "blogs" : "docs"}
                </Link>

                <article className="mx-auto mt-10 max-w-4xl">
                    <p className="text-sm text-[#979797]">{page.eyebrow} · {page.date}</p>
                    <h1 className="mt-4 text-3xl font-medium tracking-[-0.04em] sm:text-5xl">{page.title}</h1>
                    <p className="mt-5 max-w-3xl text-sm leading-7 text-[#b8b8b8] sm:text-base sm:leading-8">{page.summary}</p>

                    <div className="mt-10 overflow-hidden rounded-xl bg-[#0b0b0b] p-3">
                        <Image src={page.image} alt={page.title} width={1200} height={680} className="w-full rounded-lg object-cover" />
                    </div>

                    <div className="mt-12 space-y-10">
                        {page.sections.map((section) => (
                            <section key={section.heading}>
                                <h2 className="text-xl font-medium tracking-[-0.02em]">{section.heading}</h2>
                                <div className="mt-4 space-y-4 text-sm leading-7 text-[#b8b8b8]">
                                    {section.body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                                </div>
                            </section>
                        ))}
                    </div>
                </article>
            </main>
            <Footer />
        </div>
    );
}
