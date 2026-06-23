import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import { ContentPage, contentPages } from "@/lib/content-pages";
import { absoluteUrl } from "@/lib/seo";
import Image from "next/image";
import Link from "next/link";

export default function ContentPageView({ page }: { page: ContentPage }) {
    const heroImageClass = "aspect-[16/9] w-full rounded-lg object-cover object-center";
    const introClass = "flex flex-col items-center text-center";
    const summaryClass = "mt-5 max-w-3xl text-base leading-8 text-[#b8b8b8]";
    const relatedWriting = Object.values(contentPages)
        .filter((item) => item.href !== page.href && item.type !== "Research")
        .slice(0, 2);
    const structuredData = {
        "@context": "https://schema.org",
        "@type": page.type === "Research" ? "ScholarlyArticle" : page.type === "Blog" ? "BlogPosting" : "Article",
        headline: page.title,
        description: page.summary,
        image: absoluteUrl(page.image),
        url: absoluteUrl(page.href),
        datePublished: page.date,
        author: {
            "@type": "Organization",
            name: "Nap Code",
            url: absoluteUrl("/"),
        },
        publisher: {
            "@type": "Organization",
            name: "Nap Code",
            logo: {
                "@type": "ImageObject",
                url: absoluteUrl("/logo.png"),
            },
        },
    };

    return (
        <div className="min-h-screen bg-black text-white">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
            />
            <Navbar />
            <main className="mx-auto site-x-padding pt-14 pb-40 sm:pb-48 lg:pb-56">
                <article className="mx-auto mt-10 max-w-4xl">
                    <div className={introClass}>
                        <p className="text-sm text-[#979797]">{page.eyebrow} · {page.date}</p>
                        <h1 className="mt-4 max-w-4xl text-3xl font-medium tracking-[-0.04em] sm:text-5xl">{page.title}</h1>
                        <p className={summaryClass}>{page.summary}</p>
                        {page.pdfHref ? (
                            <a
                                href={page.pdfHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-7 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black transition hover:bg-[#d9d9d9]"
                            >
                                Read PDF
                                <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <path d="M6 14 14 6" />
                                    <path d="M8 6h6v6" />
                                </svg>
                            </a>
                        ) : null}
                    </div>

                    <div className="mt-10 overflow-hidden rounded-xl bg-[#0b0b0b] p-3">
                        {page.video ? (
                            <video
                                src={page.video}
                                poster={page.image}
                                className={heroImageClass}
                                autoPlay
                                loop
                                muted
                                playsInline
                                preload="auto"
                                aria-label={page.title}
                            />
                        ) : (
                            <Image src={page.image} alt={page.title} width={1400} height={780} sizes="(min-width: 1024px) 64rem, (min-width: 640px) calc(100vw - 160px), calc(100vw - 40px)" priority className={heroImageClass} />
                        )}
                    </div>

                    <div className="mt-14 space-y-12">
                        {page.sections.map((section) => (
                            <section key={section.heading}>
                                <h2 className="text-2xl font-medium tracking-[-0.03em]">{section.heading}</h2>
                                <div className="mt-5 space-y-5 text-base leading-8 text-[#b8b8b8]">
                                    {section.body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                                </div>
                                {section.image ? (
                                    <figure className="mt-8 overflow-hidden rounded-xl bg-[#0b0b0b] p-3">
                                        <Image src={section.image.src} alt={section.image.alt} width={1400} height={780} sizes="(min-width: 1024px) 64rem, (min-width: 640px) calc(100vw - 160px), calc(100vw - 40px)" className="aspect-[16/9] w-full rounded-lg object-cover object-center" />
                                        {section.image.caption ? (
                                            <figcaption className="px-1 pt-3 text-xs leading-5 text-[#8a8a8a]">{section.image.caption}</figcaption>
                                        ) : null}
                                    </figure>
                                ) : null}
                            </section>
                        ))}
                    </div>

                    {page.type !== "Research" && relatedWriting.length > 0 ? (
                        <section className="mt-20 border-t border-white/10 pt-10">
                            <p className="text-2xl font-medium tracking-[-0.035em] text-white sm:text-3xl">Read more blogs</p>
                            <div className="mt-7 grid gap-5 sm:grid-cols-2">
                                {relatedWriting.map((item) => (
                                    <Link key={item.href} href={item.href} className="group block border-l border-white/20 pl-5 transition hover:border-white">
                                        <p className="text-xs text-[#8a8a8a]">{item.eyebrow} · {item.date}</p>
                                        <h2 className="mt-2 text-xl font-medium tracking-[-0.035em] text-white transition group-hover:text-[#d9d9d9]">{item.title}</h2>
                                        <p className="mt-3 text-sm leading-6 text-[#9a9a9a]">{item.summary}</p>
                                    </Link>
                                ))}
                            </div>
                        </section>
                    ) : null}
                </article>
            </main>
            <Footer />
        </div>
    );
}
