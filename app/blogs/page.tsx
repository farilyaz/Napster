import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import { contentPages } from "@/lib/content-pages";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

const writingItems = Object.values(contentPages).filter((item) => item.type !== "Research");

export const metadata: Metadata = pageMetadata({
    title: "Blogs",
    description: "Read Nap Code articles on secure AI coding agents, visual workflows, terminal sessions, and anti-slop engineering habits.",
    path: "/blogs",
});

export default function BlogsPage() {
    return (
        <div className="min-h-screen bg-black text-white">
            <Navbar />
            <main className="mx-auto px-6 py-30 sm:px-10 lg:px-20">
                    <h1 className="text-4xl sm:text-5xl">
                        Blogs
                    </h1>
                    

                <section className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
                    {writingItems.map((item) => (
                        <Link key={item.href} href={item.href} className="">
                            <div className="overflow-hidden rounded-xl bg-[#0b0b0b]">
                                {item.video ? (
                                    <video
                                        src={item.video}
                                        poster={item.image}
                                        className="aspect-[1.45] w-full rounded-lg object-cover opacity-100"
                                        autoPlay
                                        loop
                                        muted
                                        playsInline
                                        preload="auto"
                                        aria-label={item.title}
                                    />
                                ) : (
                                    <Image src={item.image} alt={item.title} width={640} height={420} sizes="(min-width: 1024px) 30vw, 90vw" className="aspect-[1.45] w-full rounded-lg object-cover opacity-100 " />
                                )}
                            </div>
                            <article className="flex flex-col justify-center">
                                
                                <h2 className="mt-3 max-w-3xl text-xl font-medium tracking-[-0.035em] transition group-hover:text-[#d9d9d9] sm:text-2xl">
                                    {item.title}
                                </h2>
                                <p className="mt-3 max-w-3xl text-sm leading-7 text-[#b8b8b8]">{item.summary}</p>
                            </article>
                        </Link>
                    ))}
                </section>
            </main>
            <Footer />
        </div>
    );
}
