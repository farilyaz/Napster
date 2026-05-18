"use client";

import { useState } from "react";

const faqs = [
    {
        question: "What is Nap and what it does?",
        answer:
            "Nap is an AI-powered coding platform designed to completely change the way people build software. Instead of writing endless lines of code, you simply describe what you want to create — and Nap brings it to life instantly. At its core, Nap uses intelligent agentic workflows powered by advanced language models to generate, edit, and deploy full web applications in real time. You can chat naturally with the AI to design features, fix bugs, and preview your app as it evolves — all within a single, fluid workspace. There’s no setup, no backend configuration, and no hosting hassle. Everything happens right in your browser. Nap turns your ideas into live, working applications — effortlessly, beautifully, and intelligently.",
    },
    {
        question: "What models does napster support?",
        answer:
            "Napster is designed to work with multiple AI models, giving you flexibility to choose the setup that best fits your workflow.",
    },
    {
        question: "How to install napster?",
        answer:
            "You can install Napster with the command shown on the site: curl -fsSL https://napster.sh/install.sh | bash",
    },
    {
        question: "Does napster supports worktrees?",
        answer:
            "Yes. Napster supports worktrees, making it easier to isolate changes, test ideas, and keep parallel work organized.",
    },
    {
        question: "Can I run it remotely using SSH?",
        answer:
            "Yes. You can run Napster remotely over SSH as long as your environment and repository are available on the target machine.",
    },
];

export default function FAQ() {
    const [openIndex, setOpenIndex] = useState<number | null>(null);

    return (
        <section className="mt-12 flex w-full px-20 justify-center ">
            <div className="w-full py-6  sm:py-10 font-ubuntu">
                <h2 className=" py-5 text-4xl">
                    FAQs
                </h2>
                <div className="">
                    {faqs.map((faq, index) => {
                        const isOpen = openIndex === index;
                        const answerId = `faq-answer-${index}`;

                        return (
                            <div
                                key={faq.question}
                                className={index === faqs.length - 1 ? "" : "border-b border-[#282828]"}
                            >
                                <button
                                    type="button"
                                    onClick={() => setOpenIndex(isOpen ? null : index)}
                                    aria-expanded={isOpen}
                                    aria-controls={answerId}
                                    className="flex w-full items-center justify-between gap-4 py-5 text-left"
                                >
                                    <span className="text-base font-normal text-white sm:text-md">
                                        {faq.question}
                                    </span>
                                    <span
                                        aria-hidden="true"
                                        className="shrink-0 text-2xl leading-none font-normal text-[#424242]"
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
                                        <p
                                            className={`pr-10 text-sm font-normal leading-relaxed text-[#B8B8B8] transition-all duration-300 ease-out sm:text-base ${
                                                isOpen ? "translate-y-0 pb-5" : "-translate-y-1 pb-0"
                                            }`}
                                        >
                                            {faq.answer}
                                        </p>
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
