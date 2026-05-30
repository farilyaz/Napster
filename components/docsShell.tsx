"use client";

import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import { DocsPage, docsNavigation } from "@/lib/docs-pages";
import Image from "next/image";
import Link from "next/link";
import type { MouseEvent } from "react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

function CodeBlock({ children }: { children: string }) {
    const [copied, setCopied] = useState(false);

    const copyCode = async () => {
        try {
            await navigator.clipboard.writeText(children);
        } catch {
            const textarea = document.createElement("textarea");
            textarea.value = children;
            textarea.setAttribute("readonly", "");
            textarea.style.position = "fixed";
            textarea.style.opacity = "0";
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand("copy");
            document.body.removeChild(textarea);
        }

        setCopied(true);
        window.setTimeout(() => setCopied(false), 1400);
    };

    return (
        <div className="mt-5 overflow-hidden rounded-xl border border-white/10 bg-[#050505] shadow-[0_18px_60px_rgba(0,0,0,0.35)]">
            <div className="flex items-center justify-between border-b border-white/10 bg-[#0d0d0d] px-4 py-2">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
                </div>
                <button
                    type="button"
                    onClick={copyCode}
                    className="flex items-center gap-1.5 rounded-md px-2 py-1 font-mono text-[11px] text-[#8a8a8a] transition hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30"
                    aria-label="Copy code block"
                >
                    {copied ? (
                        <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 text-white" fill="currentColor" aria-hidden="true">
                            <path d="M8.2 14.3 3.9 10l1.3-1.3 3 3 6.6-6.6L16.1 6z" />
                        </svg>
                    ) : (
                        <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                            <rect x="7" y="5" width="8" height="10" rx="1.5" />
                            <path d="M5 12.5V4.8A1.8 1.8 0 0 1 6.8 3h5.7" />
                        </svg>
                    )}
                    <span>{copied ? "Copied" : "Copy"}</span>
                </button>
            </div>
            <pre className="overflow-x-auto px-4 py-4 font-mono text-xs leading-6 text-[#ededed]">
                <code>{children}</code>
            </pre>
        </div>
    );
}

function hrefFor(id: string) {
    return `/docs/${id}`;
}

function MediaFrame({ src, alt, caption, type = "image", poster }: { src: string; alt: string; caption: string; type?: "image" | "video"; poster?: string }) {
    const isCommandImage = src.includes("/images/commands/");

    return (
        <figure className={`mt-6 rounded-xl bg-[#0b0b0b] p-3 ${isCommandImage ? "mx-auto max-w-xl" : "mx-auto max-w-2xl"}`}>
            {type === "video" ? (
                <video
                    src={src}
                    poster={poster}
                    className="aspect-[16/9] w-full rounded-lg object-cover"
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload="auto"
                    aria-label={alt}
                />
            ) : (
                <Image
                    src={src}
                    alt={alt}
                    width={isCommandImage ? 900 : 1400}
                    height={isCommandImage ? 720 : 840}
                    unoptimized
                    sizes={isCommandImage ? "(min-width: 1280px) 36rem, 90vw" : "(min-width: 1280px) 42rem, 90vw"}
                    className="h-auto w-full rounded-lg object-contain"
                />
            )}
            <figcaption className="px-1 pt-3 text-xs leading-5 text-[#7c7c7c]">{caption}</figcaption>
        </figure>
    );
}

export default function DocsShell({ page }: { page: DocsPage }) {
    const [activeSection, setActiveSection] = useState(page.sections[0]?.id || "");
    const [hoveredSection, setHoveredSection] = useState<string | null>(null);
    const [docsMenuOpen, setDocsMenuOpen] = useState(false);
    const [copiedDocsText, setCopiedDocsText] = useState(false);
    const rightNavRef = useRef<HTMLElement | null>(null);
    const sectionLinkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
    const [indicatorStyle, setIndicatorStyle] = useState({ top: 0, height: 0, opacity: 0 });
    const activeNavItem = docsNavigation.flatMap((group) => group.items).find((item) => item.id === page.id);
    const highlightedSection = hoveredSection || activeSection;
    const docsText = useMemo(() => {
        return [
            page.title,
            page.summary,
            ...page.sections.flatMap((section) => [
                section.title,
                ...section.body,
                ...(section.bullets || []),
                ...(section.code ? [section.code] : []),
            ]),
        ].join("\n\n");
    }, [page]);

    useEffect(() => {
        let frame = 0;

        const updateActiveSection = () => {
            frame = 0;
            const readingLine = 130;
            const pageBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 16;
            let nextSection = page.sections[0]?.id || "";

            for (const section of page.sections) {
                const element = document.getElementById(section.id);
                if (!element) continue;

                if (element.getBoundingClientRect().top <= readingLine) {
                    nextSection = section.id;
                } else {
                    break;
                }
            }

            if (pageBottom && page.sections.length > 0) {
                nextSection = page.sections[page.sections.length - 1].id;
            }

            setActiveSection((current) => (current === nextSection ? current : nextSection));
        };

        const scheduleUpdate = () => {
            if (frame) return;
            frame = window.requestAnimationFrame(updateActiveSection);
        };

        updateActiveSection();
        window.addEventListener("scroll", scheduleUpdate, { passive: true });
        window.addEventListener("resize", scheduleUpdate);

        return () => {
            if (frame) window.cancelAnimationFrame(frame);
            window.removeEventListener("scroll", scheduleUpdate);
            window.removeEventListener("resize", scheduleUpdate);
        };
    }, [page]);

    useLayoutEffect(() => {
        const updateIndicator = () => {
            const activeLink = sectionLinkRefs.current[highlightedSection];

            if (!activeLink) {
                setIndicatorStyle((current) => ({ ...current, opacity: 0 }));
                return;
            }

            setIndicatorStyle({
                top: activeLink.offsetTop,
                height: activeLink.offsetHeight,
                opacity: 1,
            });
        };

        updateIndicator();
        window.addEventListener("resize", updateIndicator);

        return () => window.removeEventListener("resize", updateIndicator);
    }, [highlightedSection, page.sections]);

    const scrollToSection = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
        event.preventDefault();
        setHoveredSection(null);
        setActiveSection(id);
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
        window.history.replaceState(null, "", `#${id}`);
    };

    const copyDocsText = async () => {
        try {
            await navigator.clipboard.writeText(docsText);
        } catch {
            const textarea = document.createElement("textarea");
            textarea.value = docsText;
            textarea.setAttribute("readonly", "");
            textarea.style.position = "fixed";
            textarea.style.opacity = "0";
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand("copy");
            document.body.removeChild(textarea);
        }

        setCopiedDocsText(true);
        window.setTimeout(() => setCopiedDocsText(false), 1600);
    };

    return (
        <div className="min-h-screen bg-black text-white">
            <Navbar />
            <main className="w-full px-4 py-10 sm:px-6 lg:px-20">
                <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-[220px_minmax(0,660px)_180px]">
                <aside className="min-w-0 pb-10 lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:overflow-y-auto lg:pr-4">
                    <div className="sticky top-14 z-30 lg:hidden">
                        <button
                            type="button"
                            onClick={() => setDocsMenuOpen((open) => !open)}
                            className="flex w-full items-center justify-between rounded-xl bg-[#101010] px-4 py-3 text-left text-sm text-white"
                            aria-expanded={docsMenuOpen}
                            aria-controls="mobile-docs-menu"
                        >
                            <span>
                                <span className="block text-xs text-[#7c7c7c]">Docs menu</span>
                                <span className="mt-1 block">{activeNavItem?.label || page.label}</span>
                            </span>
                            <svg
                                viewBox="0 0 20 20"
                                className={`h-4 w-4 text-[#8a8a8a] transition-transform duration-300 ${docsMenuOpen ? "rotate-180" : "rotate-0"}`}
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                aria-hidden="true"
                            >
                                <path d="m5 8 5 5 5-5" />
                            </svg>
                        </button>

                        <div
                            id="mobile-docs-menu"
                            className={`grid transition-all duration-300 ease-out ${
                                docsMenuOpen ? "mt-3 grid-rows-[1fr] opacity-100" : "mt-0 grid-rows-[0fr] opacity-0"
                            }`}
                        >
                            <div className="overflow-hidden rounded-xl bg-[#101010]">
                                <nav className="max-h-[62vh] overflow-y-auto p-3" aria-label="Mobile docs navigation">
                                    {docsNavigation.map((group) => (
                                        <div key={group.title} className="py-2 first:pt-0 last:pb-0">
                                            <h2 className="px-2 text-xs font-medium text-[#6f6f6f]">{group.title}</h2>
                                            <div className="mt-2 flex flex-col gap-1">
                                                {group.items.map((item) => {
                                                    const isActive = page.id === item.id;
                                                    return (
                                                        <Link
                                                            key={item.id}
                                                            href={hrefFor(item.id)}
                                                            onClick={() => setDocsMenuOpen(false)}
                                                            className={`block rounded-lg px-2 py-2 text-sm transition ${
                                                                isActive
                                                                    ? "bg-[#1E1E1E] text-white"
                                                                    : "text-[#9a9a9a] hover:bg-white/[0.06] hover:text-white"
                                                            }`}
                                                        >
                                                            {item.label}
                                                        </Link>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    ))}
                                </nav>
                            </div>
                        </div>
                    </div>

                    <nav className="hidden space-y-5 lg:block" aria-label="Docs navigation">
                        {docsNavigation.map((group) => (
                            <div key={group.title}>
                                <h2 className="px-3 text-xs font-medium text-[#6f6f6f]">{group.title}</h2>
                                <div className="mt-2 flex flex-col gap-1">
                                    {group.items.map((item) => {
                                        const isActive = page.id === item.id;
                                        return (
                                            <Link
                                                key={item.id}
                                                href={hrefFor(item.id)}
                                                className={`block rounded-lg px-3 py-2 text-sm transition ${
                                                    isActive
                                                        ? "bg-[#1E1E1E] text-white"
                                                        : "text-[#9a9a9a] hover:bg-white/[0.06] hover:text-white"
                                                }`}
                                            >
                                                {item.label}
                                            </Link>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </nav>
                </aside>

                <article className="mx-auto w-full min-w-0 max-w-2xl pb-30">
                    <div className="pb-8">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#8a8a8a]">
                            <span>Docs</span>
                            <span>/</span>
                            <span>{page.group}</span>
                        </div>
                        <h1 className="mt-4 text-3xl font-medium tracking-[-0.045em] text-white sm:text-4xl">{page.title}</h1>
                        <p className="mt-4 text-sm leading-7 text-[#b8b8b8]">{page.summary}</p>
                    </div>

                    <div className="space-y-10">
                        {page.sections.map((section) => (
                            <section key={section.id} id={section.id} data-doc-section className="scroll-mt-24">
                                <h2 className="text-xl font-medium tracking-[-0.025em] text-white">{section.title}</h2>
                                <div className="mt-4 space-y-4 text-sm leading-7 text-[#a7a7a7]">
                                    {section.body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                                </div>
                                {section.bullets ? (
                                    <ul className="mt-5 space-y-3 text-sm leading-6 text-[#b8b8b8]">
                                        {section.bullets.map((bullet) => (
                                            <li key={bullet} className="flex gap-3">
                                                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-white/70" />
                                                <span>{bullet}</span>
                                            </li>
                                        ))}
                                    </ul>
                                ) : null}
                                {section.code ? <CodeBlock>{section.code}</CodeBlock> : null}
                                {section.image ? <MediaFrame {...section.image} /> : null}
                            </section>
                        ))}
                    </div>
                </article>

                <aside className="hidden min-w-0 lg:block lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:overflow-y-auto lg:pl-2">
                    <div className="mb-4 rounded-xl bg-[#0b0b0b] p-3">
                        <p className="text-xs font-medium text-[#6f6f6f]">Current topic</p>
                        <p className="mt-1 text-sm text-white">{page.label}</p>
                    </div>
                    <p className="text-xs font-medium text-[#6f6f6f]">On this page</p>
                    <nav ref={rightNavRef} className="relative mt-3 border-l border-white/10" aria-label="On this page">
                        <span
                            className="absolute -left-px top-0 w-px bg-white transition-all duration-300 ease-out"
                            style={{
                                height: indicatorStyle.height,
                                opacity: indicatorStyle.opacity,
                                transform: `translateY(${indicatorStyle.top}px)`,
                            }}
                            aria-hidden="true"
                        />
                        <div className="flex flex-col gap-1">
                            {page.sections.map((section) => {
                                const isHighlighted = highlightedSection === section.id;
                                return (
                                    <a
                                        key={section.id}
                                        ref={(node) => {
                                            sectionLinkRefs.current[section.id] = node;
                                        }}
                                        href={`#${section.id}`}
                                        onClick={(event) => scrollToSection(event, section.id)}
                                        onMouseEnter={() => setHoveredSection(section.id)}
                                        onMouseLeave={() => setHoveredSection(null)}
                                        onFocus={() => setHoveredSection(section.id)}
                                        onBlur={() => setHoveredSection(null)}
                                        aria-current={activeSection === section.id ? "location" : undefined}
                                        className={`relative z-10 block cursor-pointer px-4 py-2 text-sm outline-none transition-colors duration-200 focus-visible:text-white ${
                                            isHighlighted ? "text-white" : "text-[#8a8a8a] hover:text-white"
                                        }`}
                                    >
                                        {section.title}
                                    </a>
                                );
                            })}
                        </div>
                    </nav>
                    <button
                        type="button"
                        onClick={copyDocsText}
                        className="mt-5 flex w-full items-center justify-between rounded-xl bg-[#101010] px-3 py-2 text-left text-sm text-[#b8b8b8] transition hover:bg-[#161616] hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30"
                    >
                        <span>{copiedDocsText ? "Copied docs text" : "Copy page text"}</span>
                        {copiedDocsText ? (
                            <svg viewBox="0 0 20 20" className="h-4 w-4 text-white" fill="currentColor" aria-hidden="true">
                                <path d="M8.2 14.3 3.9 10l1.3-1.3 3 3 6.6-6.6L16.1 6z" />
                            </svg>
                        ) : (
                            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                                <rect x="7" y="5" width="8" height="10" rx="1.5" />
                                <path d="M5 12.5V4.8A1.8 1.8 0 0 1 6.8 3h5.7" />
                            </svg>
                        )}
                    </button>
                </aside>
                </div>
            </main>
            <Footer />
        </div>
    );
}
