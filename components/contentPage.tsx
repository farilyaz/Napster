import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import { ContentPage } from "@/lib/content-pages";
import Image from "next/image";
import Link from "next/link";

export default function ContentPageView({ page }: { page: ContentPage }) {
    const backHref = page.type === "Research" ? "/research" : "/blogs";
    const backLabel = page.type === "Research" ? "research" : "blogs";

    return (
        <div className="min-h-screen bg-black text-white">
            <Navbar />
            <main className="mx-auto max-w-5xl px-6 py-14 sm:px-10 lg:px-20">
                <Link href={backHref} className="text-sm text-[#979797] transition hover:text-white">
                    Back to {backLabel}
                </Link>

                <article className="mx-auto mt-10 max-w-4xl">
                    <p className="text-sm text-[#979797]">{page.eyebrow} · {page.date}</p>
                    <h1 className="mt-4 max-w-4xl text-3xl font-medium tracking-[-0.04em] sm:text-5xl">{page.title}</h1>
                    <p className="mt-5 max-w-3xl text-base leading-8 text-[#b8b8b8]">{page.summary}</p>

                    <div className="mt-10 overflow-hidden rounded-xl bg-[#0b0b0b] p-3">
                        <Image src={page.image} alt={page.title} width={1400} height={780} className="w-full rounded-lg object-cover" />
                    </div>

                    <div className="mt-14 space-y-12">
                        {page.sections.map((section) => (
                            <section key={section.heading}>
                                <h2 className="text-2xl font-medium tracking-[-0.03em]">{section.heading}</h2>
                                <div className="mt-5 space-y-5 text-base leading-8 text-[#b8b8b8]">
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
