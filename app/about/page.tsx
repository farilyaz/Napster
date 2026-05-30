import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata({
    title: "About",
    description: "Learn how Nap Code started in Mumbai from Tripster Pvt Limited, Superflights, and the pivots that led to a secure AI coding CLI.",
    path: "/about",
});

export default function About() {
    return (
        <div className="min-h-screen bg-black text-white">
            <Navbar />
            <main className="mx-auto w-full px-5 py-24 sm:px-10 lg:px-20">
                <section className="max-w-3xl">
                    <h1 className="text-4xl font-medium tracking-[-0.04em] sm:text-5xl">About</h1>

                    <div className="mt-10 space-y-7 text-base leading-8 text-[#b8b8b8] sm:text-lg sm:leading-9">
                        <p>
                            Nap started in the summer of 2025 in Mumbai, inside a small company called Tripster Pvt Limited. The first idea was not an AI coding CLI. It was a flight booking platform called Superflights, built by people who were trying to move fast, learn fast, and make something useful from the ground up.
                        </p>

                        <p>
                            Tripster was co-founded by Prathmesh Avhad and Farzeen Ilyas Zargar after dropping college and choosing to build instead of waiting for permission. Superflights was the starting point: a real product attempt, a real operating lesson, and the place where the team began to understand how much software work gets slowed down by messy code, unclear decisions, and tools that do not truly understand the project they are touching.
                        </p>

                        <p>
                            From there, the company kept pivoting. Each version taught something sharper. The team moved through travel, product tooling, automation, code workflows, and AI-assisted development before arriving at Nap. The shape changed, but the underlying problem stayed the same: builders need help shipping faster without creating code that becomes painful, unsafe, or impossible to maintain.
                        </p>

                        <p>
                            Nap is the result of those pivots. It is a secure AI coding CLI for developers who want speed, but not slop. It is built for production codebases, terminal workflows, code review, debugging, refactoring, and security-aware engineering. The goal is not to make AI write more code for the sake of volume. The goal is to help developers make better changes with more context, less noise, and more confidence.
                        </p>

                        <p>
                            We care about anti-slop code because we have lived the other side of it. Fast output is not enough if the result is hard to review, breaks the product, or hides risk inside a giant diff. Nap is built around the belief that AI should help developers think more clearly, inspect more carefully, and ship software that still feels intentional.
                        </p>

                        <p>
                            Today, Nap Code is focused on making AI coding practical for serious engineering work: secure code review, terminal-native workflows, parallel agents, usage visibility, and tools that respect how real repositories are built. It comes from a founder journey full of pivots, pressure, and experiments, and it is still shaped by that same bias toward building in the open, learning quickly, and improving the product by using it on real work.
                        </p>
                    </div>
                </section>
            </main>
            <Footer />
        </div>
    );
}
