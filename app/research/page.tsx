import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import { contentPages } from "@/lib/content-pages";
import Image from "next/image";
import Link from "next/link";

const researchItems = Object.values(contentPages).filter((item) => item.type === "Research");

export default function Research() {
    return (
        <div className="min-h-screen bg-black text-white">
            <Navbar />
            <main className="mx-auto max-w-6xl px-6 py-16 sm:px-10 lg:px-20">
                <section>
                    <p className="text-sm text-[#8a8a8a]">Research</p>
                    <h1 className="mt-4 max-w-3xl text-4xl font-medium tracking-[-0.05em] sm:text-5xl">
                        Research papers and evaluations from Nap.
                    </h1>
                    <p className="mt-5 max-w-2xl text-sm leading-7 text-[#979797]">
                        Deeper research notes stay separate from blogs and articles, covering benchmarks, orchestration, visual memory, and agent evaluation.
                    </p>
                </section>

                <section className="mt-12 grid gap-4 lg:grid-cols-3">
                    {researchItems.map((item) => (
                        <Link key={item.href} href={item.href} className="group rounded-xl bg-[#0b0b0b] p-3 transition hover:bg-[#141414]">
                            <Image src={item.image} alt={item.title} width={900} height={560} className="aspect-[1.45] w-full rounded-lg object-cover opacity-85 transition duration-300 group-hover:scale-[1.01] group-hover:opacity-100" />
                            <div className="p-3">
                                <p className="text-xs text-[#8a8a8a]">{item.eyebrow} · {item.date}</p>
                                <h2 className="mt-3 text-xl font-medium leading-7">{item.title}</h2>
                                <p className="mt-3 text-sm leading-7 text-[#b8b8b8]">{item.summary}</p>
                            </div>
                        </Link>
                    ))}
                </section>
            </main>
            <Footer />
        </div>
    );
}
