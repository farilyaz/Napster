import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import { contentPages } from "@/lib/content-pages";
import Link from "next/link";

const blogItems = [contentPages["nap-code-launch"], contentPages["production-coding-agents"], contentPages["advanced-graphic-memory"]];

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
                        <Link key={item.href} href={item.href} className="rounded-xl bg-[#0b0b0b] p-5 transition hover:bg-[#141414]">
                            <p className="text-xs text-[#979797]">{item.eyebrow} · {item.date}</p>
                            <h2 className="mt-3 text-xl font-medium leading-7">{item.title}</h2>
                            <p className="mt-3 text-sm leading-7 text-[#b8b8b8]">{item.summary}</p>
                        </Link>
                    ))}
                </section>
            </main>
            <Footer />
        </div>
    );
}
