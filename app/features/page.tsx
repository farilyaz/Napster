import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import { contentPages } from "@/lib/content-pages";
import Link from "next/link";

const featurePages = [contentPages["security-focused-code"], contentPages["anti-slop-efficient-code"]];

export default function FeaturesPage() {
    return (
        <div className="min-h-screen bg-black text-white">
            <Navbar />
            <main className="px-6 py-16 sm:px-10 lg:px-20">
                <h1 className="text-3xl font-medium tracking-[-0.04em]">Features</h1>
                <p className="mt-3 max-w-2xl text-sm leading-7 text-[#979797]">Security-focused workflows and anti-slop engineering patterns for production teams.</p>
                <section className="mt-10 grid gap-4 lg:grid-cols-2">
                    {featurePages.map((page) => (
                        <Link key={page.href} href={page.href} className="rounded-xl bg-[#0b0b0b] p-5 transition hover:bg-[#141414]">
                            <p className="text-xs text-[#979797]">{page.eyebrow}</p>
                            <h2 className="mt-3 text-xl font-medium">{page.title}</h2>
                            <p className="mt-3 text-sm leading-7 text-[#b8b8b8]">{page.summary}</p>
                        </Link>
                    ))}
                </section>
            </main>
            <Footer />
        </div>
    );
}
