"use client";

import { Funnel_Sans } from "next/font/google";
import { useState } from "react";

const funnelSans = Funnel_Sans({
    subsets: ["latin"],
    weight: ["700", "800"],
    display: "swap",
    preload: false,
});

const faqs = [
    {
        question: "What is an AI coding CLI, and how is Nap different?",
        answer: [
            "An AI coding CLI is a coding assistant that works from your terminal instead of only living inside a chat box. Nap runs close to your repository, package manager, tests, and Git workflow, so it can help with real engineering tasks instead of isolated snippets.",
            "Nap is different because it is built around secure AI coding and anti-slop code. It is meant to help produce changes that are scoped, understandable, reviewable, and safer to ship. Instead of treating your project like a blank text file, Nap is designed to work with your existing structure and make thoughtful changes inside it.",
        ],
    },
    {
        question: "How do I install Nap CLI from the terminal?",
        answer: [
            "Open your terminal first. On macOS or Linux, that usually means opening the Terminal app. On Windows, you can use PowerShell, Command Prompt, or a terminal inside your code editor.",
            "Then run npm i -g nap-cli. This installs Nap globally on your computer, which means the Nap command becomes available from any project folder. Once the install finishes, move into the folder where your code lives and start using Nap there.",
            "If the command does not work, check that Node.js and npm are installed on your machine. npm comes with Node.js, so installing the latest stable version of Node usually fixes that setup step.",
        ],
    },
    {
        question: "How does Nap help write anti-slop code?",
        answer: [
            "Anti-slop code means code that is not careless, bloated, vague, or difficult to maintain. A lot of AI coding tools can generate something quickly, but speed alone is not enough if the result creates bugs, confusing files, or hidden security problems.",
            "Nap is built around the idea that generated code should still feel intentional. The changes should be scoped, readable, practical, and connected to the way your project already works. The goal is not just to make code appear faster. The goal is to help you ship cleaner anti-slop code with less chaos.",
        ],
    },
    {
        question: "Can Nap review code for security issues?",
        answer: [
            "Nap is especially useful when code touches sensitive parts of a product, like authentication, APIs, databases, payments, permissions, environment variables, or user data. These are areas where sloppy code can become expensive very quickly.",
            "Nap does not replace a human security review, and it should not be treated like magic. What it does is help keep secure AI coding in the workflow while code is being created or changed. The aim is to make risky edits easier to inspect, easier to reason about, and less likely to become a giant unreadable diff.",
        ],
    },
    {
        question: "Can I use Nap for AI code review inside an existing codebase?",
        answer: [
            "Yes. Nap is meant to be used inside real project folders, not just brand-new starter templates. You can open your terminal, go into an existing app, and use Nap to help with features, fixes, refactors, cleanup, and AI code review.",
            "This is where a CLI-based workflow is useful. Nap can sit close to your repository, your package manager, your tests, and your normal development process. You do not have to abandon the way your project is organized just to get AI assistance. The point is to make your current workflow stronger, not replace it with a messy one.",
        ],
    },
];

const enterpriseFaqs = [
    {
        question: "How does Nap work for an engineering team, not just one developer?",
        answer: [
            "Nap for enterprise teams is meant to fit into the way a real engineering org already ships software. Developers can use Nap from the terminal for feature work, code review, debugging, security checks, refactors, and release cleanup, while admins can keep usage, billing, seats, and access under control.",
            "The important part is consistency. A team can use shared rules, common review expectations, security-first workflows, and organisation-level usage tracking so Nap does not become a random tool used differently by every person. The goal is to make AI coding useful without making the codebase harder to govern.",
        ],
    },
    {
        question: "Can Nap be rolled out safely across a private codebase?",
        answer: [
            "Yes, but we prefer doing it carefully. Enterprise rollout should start with a small group, a few representative repositories, and clear rules for what Nap can and cannot change. That gives your team room to test the workflow before it becomes part of daily engineering.",
            "Security-sensitive areas like auth, payments, database policies, infrastructure, secrets, and customer data should be handled with extra review. Nap is designed around inspect-first workflows, scoped diffs, and visible verification so the team can understand what changed before anything is merged.",
        ],
    },
    {
        question: "How does billing work for teams and organisations?",
        answer: [
            "Enterprise billing can be handled at the organisation level instead of every developer paying separately. Seats, usage, credits, invoices, and plan details can be connected to the company account so finance and engineering both have a cleaner view of spend.",
            "For larger teams, this matters because AI usage should not be invisible. You should be able to understand who is using Nap, how much is being used, what plan the team is on, and when the next billing cycle happens. That makes it easier to forecast spend and avoid surprise usage problems.",
        ],
    },
    {
        question: "What kind of support do enterprise teams get?",
        answer: [
            "Enterprise teams can reach us for onboarding, rollout planning, workflow design, billing questions, and help shaping Nap around the way their engineering team works. If your team has strict security, review, or compliance habits, we can help map Nap into those habits instead of forcing a generic setup.",
            "You can write to support@nap-code.com with your team size, codebase type, security concerns, and what you want Nap to help with first. We will use that context to recommend a practical rollout instead of handing you a vague sales answer.",
        ],
    },
    {
        question: "Can Nap help with security reviews and anti-slop standards across the company?",
        answer: [
            "That is one of the main reasons teams bring Nap in. Nap can help developers review risky changes, inspect generated code, check sensitive flows, and keep diffs smaller and easier to reason about. It is especially useful around auth, permissions, APIs, billing, Supabase, environment handling, and production-facing code.",
            "Nap should not replace your final human review, but it can make the review process stronger. The point is to catch more problems earlier, make AI-generated patches less messy, and give teams a shared standard for what good, secure, anti-slop code should look like.",
        ],
    },
];

type FAQVariant = "default" | "enterprise";

export default function FAQ({ variant = "default" }: { variant?: FAQVariant }) {
    const [openIndex, setOpenIndex] = useState<number | null>(0);
    const activeFaqs = variant === "enterprise" ? enterpriseFaqs : faqs;

    return (
        <section className="mt-6 flex w-full justify-center site-x-padding">
            <div className="w-full py-4 font-ubuntu sm:py-6">
                <h2 className={`${funnelSans.className} w-full py-3 font-bold -tracking-[0.02em] text-white sm:text-3xl`}>FAQs</h2>
                <div className="mt-6">
                    {activeFaqs.map((faq, index) => {
                        const isOpen = openIndex === index;
                        const answerId = `faq-answer-${index}`;

                        return (
                            <div
                                key={faq.question}
                                className={index === activeFaqs.length - 1 ? "" : "border-b border-[#282828]"}
                            >
                                <button
                                    type="button"
                                    onClick={() => setOpenIndex(isOpen ? null : index)}
                                    aria-expanded={isOpen}
                                    aria-controls={answerId}
                                    className="flex w-full items-center justify-between gap-6 py-6 text-left"
                                >
                                    <span className="text-md font-normal leading-7 text-white sm:text-lg">
                                        {faq.question}
                                    </span>
                                    <span
                                        aria-hidden="true"
                                        className="shrink-0 text-3xl leading-none font-normal text-[#6a6a6a]"
                                    >
                                        {isOpen ? "-" : "+"}
                                    </span>
                                </button>
                                <div
                                    id={answerId}
                                    className={`grid overflow-hidden transition-all duration-300 ease-out ${
                                        isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                                    }`}
                                >
                                    <div className="min-h-0">
                                        <div
                                            className={`w-full space-y-4 pr-0 text-base font-normal leading-7 text-[#B8B8B8] transition-all duration-300 ease-out sm:pr-12 sm:text-lg sm:leading-8 ${
                                                isOpen ? "translate-y-0 pb-8" : "-translate-y-1 pb-0"
                                            }`}
                                        >
                                            {faq.answer.map((paragraph) => (
                                                <p key={paragraph}>{paragraph}</p>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
