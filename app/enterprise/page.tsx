import EnterpriseForm from "@/components/enterpriseForm";
import FAQ from "@/components/faqs";
import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import Trust from "@/components/trust";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata({
    title: "Enterprise",
    description: "Bring Nap Code to fast-moving engineering teams with enterprise access, rollout support, and security-focused AI coding workflows.",
    path: "/enterprise",
});

export default function Enterprise() {
    return (
        <div className="min-h-screen bg-black text-white">
            <Navbar />

            <main className="w-full px-6 py-30 sm:px-10 lg:px-20">
                <section className="mx-auto w-full">
                    <div>
                        <h1 className="text-left text-3xl font-bold leading-tight sm:text-5xl">
                            <span className="text-[#3D3D3D]">Enterprise.</span>
                            <br />
                            <span className="text-white">For fast moving teams.</span>
                        </h1>
                        <p className="mt-4 max-w-3xl text-sm leading-6 text-[#9a9a9a]">
                            Fill the information below and we’ll get back to you soon.
                        </p>
                    </div>
                </section>

                <section className="mx-auto mt-32 max-w-4xl">
                    <EnterpriseForm />
                </section>
            </main>

            <Trust />
            <section className="pb-20">
                <FAQ variant="enterprise" />
            </section>
            <Footer />
        </div>
    );
}
