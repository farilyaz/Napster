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
                    <form action="mailto:support@nap-code.com" method="post" encType="text/plain" className="bg-transparent">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <label className="block">
                                <span className="text-sm text-[#b8b8b8]">Name</span>
                                <input name="name" type="text" required className="mt-2 w-full rounded-xl bg-[#181818] px-5 py-3 text-sm text-white outline-none ring-1 ring-white/10 transition placeholder:text-[#525252] focus:ring-white/25" placeholder="Your name" />
                            </label>
                            <label className="block">
                                <span className="text-sm text-[#b8b8b8]">Role</span>
                                <input name="role" type="text" required className="mt-2 w-full rounded-xl bg-[#181818] px-5 py-3 text-sm text-white outline-none ring-1 ring-white/10 transition placeholder:text-[#525252] focus:ring-white/25" placeholder="Founder, CTO, Engineering Lead" />
                            </label>
                        </div>

                        <label className="mt-4 block">
                            <span className="text-sm text-[#b8b8b8]">Company name</span>
                            <input name="company" type="text" required className="mt-2 w-full rounded-xl bg-[#181818] px-5 py-3 text-sm text-white outline-none ring-1 ring-white/10 transition placeholder:text-[#525252] focus:ring-white/25" placeholder="Company or team name" />
                        </label>

                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                            <label className="block">
                                <span className="text-sm text-[#b8b8b8]">Company email</span>
                                <input name="email" type="email" required className="mt-2 w-full rounded-xl bg-[#181818] px-5 py-3 text-sm text-white outline-none ring-1 ring-white/10 transition placeholder:text-[#525252] focus:ring-white/25" placeholder="you@company.com" />
                            </label>
                            <label className="block">
                                <span className="text-sm text-[#b8b8b8]">Employees</span>
                                <input name="employees" type="number" min="1" required className="mt-2 w-full rounded-xl bg-[#181818] px-5 py-3 text-sm text-white outline-none ring-1 ring-white/10 transition placeholder:text-[#525252] focus:ring-white/25" placeholder="50" />
                            </label>
                        </div>

                        <label className="mt-4 block">
                            <span className="text-sm text-[#b8b8b8]">Where would you like to use Nap?</span>
                            <textarea name="use_case" required rows={7} className="mt-2 w-full resize-none rounded-xl bg-[#181818] px-5 py-4 text-sm leading-6 text-white outline-none ring-1 ring-white/10 transition placeholder:text-[#525252] focus:ring-white/25" placeholder="Tell us about your team, codebase, security needs, and rollout goals." />
                        </label>

                        <div className="mt-6 flex justify-center">
                            <button type="submit" className="inline-flex w-full items-center justify-center rounded-full bg-white px-5 py-3 text-sm font-medium text-black transition hover:bg-[#d9d9d9] sm:w-auto sm:min-w-40">
                                Send
                            </button>
                        </div>
                    </form>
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
