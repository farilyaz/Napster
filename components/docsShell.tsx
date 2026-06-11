"use client";

import Navbar from "@/components/navbar";
import { DocsPage, docsNavigation } from "@/lib/docs-pages";
import Image from "next/image";
import Link from "next/link";
import type { MouseEvent } from "react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

const terminalCommandTokens = new Set(["agent", "cd", "code", "debug", "git", "mcp", "nap", "npm", "plan", "security", "skills", "subagents", "test", "which"]);
const terminalSubcommandTokens = new Set(["add", "bin", "commit", "diff", "i", "implement", "install", "list", "plugins", "review", "run", "status", "summarize", "use"]);
const terminalColors = {
    command: "text-[#9A3C36]",
    package: "text-[#447B9E]",
    flag: "text-[#9a9a9a]",
    path: "text-[#c8a96a]",
    comment: "text-[#6f6f6f]",
    quoted: "text-[#f0f0f0]",
    text: "text-[#d8d8d8]",
};

function cleanTerminalToken(token: string) {
    return token.replace(/^[([{]+|[)\]},.;:]+$/g, "");
}

function classForTerminalToken(token: string, commandSeen: boolean) {
    const cleanToken = cleanTerminalToken(token);

    if (cleanToken === "$" || cleanToken === ">") return terminalColors.command;
    if (cleanToken.startsWith("#")) return terminalColors.comment;
    if (/^["'].*["']$/.test(token)) return terminalColors.quoted;
    if (/^-{1,2}[\w-]+/.test(cleanToken)) return terminalColors.flag;
    if (cleanToken.startsWith("@") || cleanToken.includes("@nap") || cleanToken.includes("nap-cli")) return terminalColors.package;
    if (cleanToken.includes("/") || cleanToken.startsWith("~/") || cleanToken.startsWith("./")) return terminalColors.path;
    if (terminalCommandTokens.has(cleanToken)) return terminalColors.command;
    if (commandSeen && terminalSubcommandTokens.has(cleanToken)) return terminalColors.command;

    return terminalColors.text;
}

function TerminalLine({ line, lineIndex }: { line: string; lineIndex: number }) {
    const tokens = line.match(/(\s+|["'][^"']*["']|\S+)/g) || [line];
    let commandSeen = false;
    const isCommentLine = line.trimStart().startsWith("#");

    return (
        <span className="block">
            {tokens.map((token, tokenIndex) => {
                if (/^\s+$/.test(token)) return <span key={`${lineIndex}-${tokenIndex}`}>{token}</span>;

                const className = isCommentLine ? terminalColors.comment : classForTerminalToken(token, commandSeen);
                const cleanToken = cleanTerminalToken(token);
                if (terminalCommandTokens.has(cleanToken) || cleanToken === "$" || cleanToken === ">") {
                    commandSeen = true;
                }

                return (
                    <span key={`${lineIndex}-${tokenIndex}`} className={className}>
                        {token}
                    </span>
                );
            })}
        </span>
    );
}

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
        <div className="mt-5 overflow-hidden rounded-xl bg-[#1A1A1A] shadow-[0_18px_60px_rgba(0,0,0,0.25)]">
            <div className="flex items-center justify-between px-4 py-2">
                <span className="font-mono text-[11px] text-[#7c7c7c]">bash</span>
                <button
                    type="button"
                    onClick={copyCode}
                    className="flex items-center gap-1.5 rounded-full px-2 py-1 font-mono text-[11px] text-white transition hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30"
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
            <pre className="overflow-x-auto px-4 pb-4 pt-2 font-mono text-xs leading-5">
                <code>
                    {children.split("\n").map((line, lineIndex) => (
                        <TerminalLine key={`${line}-${lineIndex}`} line={line} lineIndex={lineIndex} />
                    ))}
                </code>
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
            <figcaption className="px-1 pt-3 text-xs leading-4 text-[#7c7c7c]">{caption}</figcaption>
        </figure>
    );
}

export default function DocsShell({ page }: { page: DocsPage }) {
    const [activeSection, setActiveSection] = useState(page.sections[0]?.id || "");
    const [hoveredSection, setHoveredSection] = useState<string | null>(null);
    const [docsMenuOpen, setDocsMenuOpen] = useState(false);
    const [copiedDocsText, setCopiedDocsText] = useState(false);
    const articleScrollRef = useRef<HTMLElement | null>(null);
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
            const scrollContainer = articleScrollRef.current;
            const useArticleScroll = Boolean(scrollContainer && window.matchMedia("(min-width: 1024px)").matches);
            const readingLine = 96;
            const pageBottom = useArticleScroll && scrollContainer
                ? scrollContainer.scrollTop + scrollContainer.clientHeight >= scrollContainer.scrollHeight - 16
                : window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 16;
            let nextSection = page.sections[0]?.id || "";

            for (const section of page.sections) {
                const element = document.getElementById(section.id);
                if (!element) continue;

                const containerTop = useArticleScroll && scrollContainer ? scrollContainer.getBoundingClientRect().top : 0;
                const sectionTop = element.getBoundingClientRect().top - containerTop;

                if (sectionTop <= readingLine) {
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
        const scrollContainer = articleScrollRef.current;
        scrollContainer?.addEventListener("scroll", scheduleUpdate, { passive: true });
        window.addEventListener("scroll", scheduleUpdate, { passive: true });
        window.addEventListener("resize", scheduleUpdate);

        return () => {
            if (frame) window.cancelAnimationFrame(frame);
            scrollContainer?.removeEventListener("scroll", scheduleUpdate);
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
        const scrollContainer = articleScrollRef.current;
        const target = document.getElementById(id);
        const useArticleScroll = Boolean(scrollContainer && window.matchMedia("(min-width: 1024px)").matches);

        if (useArticleScroll && scrollContainer && target) {
            const containerTop = scrollContainer.getBoundingClientRect().top;
            const targetTop = target.getBoundingClientRect().top;
            scrollContainer.scrollTo({
                top: scrollContainer.scrollTop + targetTop - containerTop - 24,
                behavior: "smooth",
            });
        } else {
            target?.scrollIntoView({ behavior: "smooth", block: "start" });
        }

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
        <div className="min-h-screen bg-black text-white lg:h-screen lg:overflow-hidden">
            <Navbar />
            <main className="w-full site-x-padding py-6 lg:h-[calc(100vh-3rem)] lg:overflow-hidden lg:py-8">
                <div className="grid w-full grid-cols-1 gap-6 lg:h-full lg:overflow-hidden lg:grid-cols-[220px_minmax(0,1fr)_180px]">
                <aside className="min-w-0 pb-10 lg:h-full lg:overflow-y-auto lg:pt-8 lg:pr-4">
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
                                        <div key={group.title} className="py-1 first:pt-0 last:pb-0">
                                            <h2 className="text-sm font-semibold text-white">{group.title}</h2>
                                            <div className="mt-1 flex flex-col gap-0.5 pl-0">
                                                {group.items.map((item) => {
                                                    const isActive = page.id === item.id;
                                                    return (
                                                        <Link
                                                            key={item.id}
                                                            href={hrefFor(item.id)}
                                                            onClick={() => setDocsMenuOpen(false)}
                                                            className={`block rounded-lg px-2 py-1.5 text-sm transition ${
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

                    <nav className="hidden space-y-3 lg:block" aria-label="Docs navigation">
                        {docsNavigation.map((group) => (
                            <div key={group.title}>
                                <h2 className="text-sm font-semibold text-white">{group.title}</h2>
                                <div className="mt-1 flex flex-col gap-0.5 pl-0">
                                    {group.items.map((item) => {
                                        const isActive = page.id === item.id;
                                        return (
                                            <Link
                                                key={item.id}
                                                href={hrefFor(item.id)}
                                                className={`block rounded-lg px-3 py-1.5 text-sm transition ${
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

                <article ref={articleScrollRef} className="w-full min-w-0 pt-12 pb-30 pr-0 lg:h-full lg:overflow-y-auto lg:pt-8 lg:pr-4">
                    <div className="pb-8">
                        <h1 className="text-2xl font-extrabold tracking-[-0.045em] text-white sm:text-3xl">{page.title}</h1>
                        <p className="mt-2 text-sm leading-6 text-[#b8b8b8]">{page.summary}</p>
                        <button
                            type="button"
                            onClick={copyDocsText}
                            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#1E1E1E] px-4 py-2 text-sm text-[#b8b8b8] transition hover:bg-[#242424] hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30"
                            aria-label={copiedDocsText ? "Copied docs text" : "Copy docs text"}
                        >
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
                            <span>Copy</span>
                        </button>
                    </div>

                    <div className="space-y-10">
                        {page.sections.map((section) => (
                            <section key={section.id} id={section.id} data-doc-section className="scroll-mt-24">
                                <h2 className="text-lg font-bold tracking-[-0.025em] text-white">{section.title}</h2>
                                <div className="mt-4 space-y-3 text-sm leading-6 text-[#a7a7a7]">
                                    {section.body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                                </div>
                                {section.bullets ? (
                                    <ul className="mt-5 space-y-2 text-sm leading-5 text-[#b8b8b8]">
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

                <aside className="hidden min-w-0 lg:block lg:h-full lg:overflow-y-auto lg:pt-8 lg:pl-2">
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
                </aside>
                </div>
            </main>
        </div>
    );
}
