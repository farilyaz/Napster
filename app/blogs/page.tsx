import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import { siteSearchItems } from "@/lib/site-search";
import Link from "next/link";

const blogItems = siteSearchItems.filter((item) => item.type === "Blog");

export default function BlogsPage() {
    return (
        <div className="min-h-screen bg-black text-white">
            <Navbar />
            <main className="px-6 py-16 sm:px-10 lg:px-20">
                <h1 className="text-3xl font-medium tracking-[-0.04em]">Blogs</h1>
                <p className="mt-3 max-w-2xl text-sm leading-7 text-[#979797]">
                    Product notes, engineering writeups, and practical ideas for building safer software with Nap.
                </p>
                <section className="mt-10 grid gap-4 lg:grid-cols-3">
                    {blogItems.map((item) => (
                        <article key={item.href} id={item.href.split("#")[1]} className="rounded-xl bg-[#0b0b0b] p-5">
                            <p className="text-xs text-[#979797]">Blog</p>
                            <h2 className="mt-3 text-xl font-medium leading-7">{item.title}</h2>
                            <p className="mt-3 text-sm leading-7 text-[#b8b8b8]">{item.description}</p>
                            <Link href="/docs" className="mt-6 inline-flex text-sm text-[#979797] transition hover:text-white">
                                Read related docs
                            </Link>
                        </article>
                    ))}
                </section>
            </main>
            <Footer />
        </div>
    );
}
