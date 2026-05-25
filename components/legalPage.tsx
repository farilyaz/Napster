import Footer from "@/components/footer";
import Navbar from "@/components/navbar";

type LegalSection = {
    title: string;
    body: string[];
};

export default function LegalPage({
    title,
    description,
    sections,
}: {
    title: string;
    description: string;
    sections: LegalSection[];
}) {
    return (
        <div className="min-h-screen bg-black text-white">
            <Navbar />
            <main className="mx-auto w-full max-w-4xl px-6 py-28 sm:px-10 sm:py-36 lg:px-0 lg:py-44">
                <p className="text-sm text-[#8a8a8a]">Last updated: May 22, 2026</p>
                <h1 className="mt-4 text-4xl font-medium tracking-[-0.045em] sm:text-5xl">{title}</h1>
                <p className="mt-5 max-w-3xl text-sm leading-7 text-[#b8b8b8]">{description}</p>

                <div className="mt-12 space-y-10">
                    {sections.map((section) => (
                        <section key={section.title}>
                            <h2 className="text-xl font-medium tracking-[-0.025em]">{section.title}</h2>
                            <div className="mt-4 space-y-4 text-sm leading-7 text-[#a7a7a7]">
                                {section.body.map((paragraph) => (
                                    <p key={paragraph}>{paragraph}</p>
                                ))}
                            </div>
                        </section>
                    ))}
                </div>
            </main>
            <Footer />
        </div>
    );
}
