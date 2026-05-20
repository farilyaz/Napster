import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import { contentPages } from "@/lib/content-pages";
import Image from "next/image";
import Link from "next/link";

const writingItems = Object.values(contentPages).filter((item) => item.type !== "Research");

export default function BlogsPage() {
    return (
        <div className="min-h-screen bg-black text-white">
            <Navbar />
            <main className="mx-auto max-w-6xl px-6 py-16 sm:px-10 lg:px-20">
                <section>
                    <p className="text-sm text-[#8a8a8a]">Blogs</p>
                    <h1 className="mt-4 max-w-3xl text-4xl font-medium tracking-[-0.05em] sm:text-5xl">
                        Blogs, articles, and practical notes from Nap.
                    </h1>
                    <p className="mt-5 max-w-2xl text-sm leading-7 text-[#979797]">
                        Product updates, engineering essays, practical guides, and miscellaneous writing now live together here. Research papers stay separate in the research section.
                    </p>
                </section>

                <section className="mt-12 divide-y divide-white/10">
                    {writingItems.map((item, index) => (
                        <Link key={item.href} href={item.href} className="group grid gap-6 py-8 transition first:pt-0 md:grid-cols-[220px_1fr]">
                            <div className="overflow-hidden rounded-xl bg-[#0b0b0b] p-2">
                                <Image src={item.image} alt={item.title} width={640} height={420} className="aspect-[1.45] w-full rounded-lg object-cover opacity-85 transition duration-300 group-hover:scale-[1.02] group-hover:opacity-100" />
                            </div>
                            <article className="flex flex-col justify-center">
                                <div className="flex flex-wrap items-center gap-2 text-xs text-[#8a8a8a]">
                                    <span>{String(index + 1).padStart(2, "0")}</span>
                                    <span>/</span>
                                    <span>{item.eyebrow}</span>
                                    <span>/</span>
                                    <span>{item.date}</span>
                                </div>
                                <h2 className="mt-3 max-w-3xl text-2xl font-medium tracking-[-0.035em] transition group-hover:text-[#d9d9d9]">
                                    {item.title}
                                </h2>
                                <p className="mt-3 max-w-3xl text-sm leading-7 text-[#b8b8b8]">{item.summary}</p>
                                <span className="mt-5 text-sm text-white/80 transition group-hover:text-white">Read more</span>
                            </article>
                        </Link>
                    ))}
                </section>
            </main>
            <Footer />
        </div>
    );
}
