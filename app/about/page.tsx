import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata({
    title: "About",
    description: "The story of how Nap Code started in Mumbai with Tripster, Superflights, college dropouts, messy pivots, and a lot of coding.",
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
                            Nap did not start as some clean master plan. It started in the summer of 2025 in Mumbai, inside Tripster Pvt Limited, when we were trying to build a flight booking platform called Superflights. Very different product, same energy: too many tabs open, too many ideas, not enough sleep, and a strong feeling that we could probably figure it out if we kept building.
                        </p>

                        <p>
                            Tripster was co-founded by Prathmesh Avhad and Farzeen Ilyas Zargar after dropping college. Not in a cinematic way. More like, okay, sitting around and waiting for the perfect path is clearly not our thing, so let us just build something real and learn by getting punched in the face by reality. Superflights was that first punch. A good one, honestly.
                        </p>

                        <p>
                            While building Superflights, we kept running into the same boring-but-deadly problem: software gets messy so fast. You fix one thing and break two others. You ask AI for help and it gives you a giant confident diff that looks useful until you actually read it. You move fast for one week and then spend the next week cleaning up the mess.
                        </p>

                        <p>
                            So we pivoted. Then pivoted again. Travel, product tooling, automation, code workflows, AI agents, terminal stuff, review flows, security checks. A lot of it looked random from the outside, but every pivot was basically us circling the same thing: coding with AI should feel powerful without turning your repo into soup.
                        </p>

                        <p>
                            That is where Nap came from. Nap is a secure AI coding CLI for people who like speed, but hate slop. It lives close to the terminal, close to the repo, close to the actual work. The point is not to make AI vomit code faster. The point is to help you make changes that are easier to review, easier to trust, and less likely to become tomorrow&apos;s headache.
                        </p>

                        <p>
                            We care a lot about anti-slop code because we have written enough chaotic code ourselves to know the pain. Fast is fun. Fast and broken is not. Nap is our attempt at making AI coding feel more like a sharp teammate and less like a slot machine.
                        </p>

                        <p>
                            Today we are building Nap Code for developers and teams who want to ship serious software without losing their minds. Security review, code cleanup, debugging, refactors, parallel agents, terminal workflows, all of it. It is still early, still evolving, and still very much built with that college-kid-in-Mumbai energy of just opening the laptop and trying to make the thing better than it was yesterday.
                        </p>
                    </div>
                </section>
            </main>
            <Footer />
        </div>
    );
}
