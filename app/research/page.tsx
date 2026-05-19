import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import { contentPages } from "@/lib/content-pages";
import Image from "next/image";
import Link from "next/link";

const researchItems = [contentPages.benchmarks, contentPages["orchestration-systems"], contentPages["research-graphic-memory"]];

export default function Research() {
    return (
        <div className="min-h-screen bg-black text-white">
            <Navbar />
            <main className="px-6 py-16 sm:px-10 lg:px-20">
                <h1 className="text-4xl font-medium tracking-[-0.04em]">Research</h1>
                <p className="mt-3 max-w-2xl text-sm leading-7 text-[#979797]">
                    Research notes, benchmarks, and development logs from the Nap agent system.
                </p>

                <section className="mt-10 grid gap-5 lg:grid-cols-3">
                    {researchItems.map((item) => (
                        <Link key={item.href} href={item.href} className="rounded-xl bg-[#0b0b0b] p-4 transition hover:bg-[#141414]">
                            <Image src={item.image} alt={item.title} width={600} height={340} className="h-48 w-full rounded-lg object-cover" />
                            <p className="mt-4 text-xs text-[#979797]">{item.date}</p>
                            <h2 className="mt-2 text-xl font-medium leading-7">{item.title}</h2>
                            <p className="mt-3 text-sm leading-7 text-[#b8b8b8]">{item.summary}</p>
                        </Link>
                    ))}
                </section>
            </main>
            <Footer />
        </div>
    );
}
