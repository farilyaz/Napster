"use client";

import { assetPath } from "@/lib/assets";
import { trackSiteEvent } from "@/lib/analytics";
import { authLoginUrl } from "@/lib/auth-domain";
import { demoAuthBypassEnabled } from "@/lib/demo-auth";
import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { siteSearchItems } from "@/lib/site-search";
import Image from "next/image";
import Link from "next/link";
import { Work_Sans } from "next/font/google";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";

const workSans = Work_Sans({
    subsets: ["latin"],
    weight: ["800", "900"],
    style: ["italic"],
    display: "swap",
});

const navLinks = [
    { href: "/research", label: "Research" },
    { href: "/docs", label: "Docs" },
    { href: "/pricing", label: "Pricing" },
    { href: "/enterprise", label: "Enterprise" },
];

const loginHref = authLoginUrl();

export default function Navbar() {
    const [isLoggedIn, setIsLoggedIn] = useState(demoAuthBypassEnabled);
    const [searchQuery, setSearchQuery] = useState("");
    const [searchOpen, setSearchOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const searchInputRef = useRef<HTMLInputElement | null>(null);
    const router = useRouter();
    const configured = isSupabaseConfigured();

    const supabase = useMemo(() => {
        if (!configured) return null;
        return createSupabaseBrowserClient();
    }, [configured]);

    const searchResults = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        if (!query) return siteSearchItems.slice(0, 5);

        return siteSearchItems
            .map((item) => {
                const haystack = [item.title, item.type, item.description, ...item.keywords].join(" ").toLowerCase();
                const score = item.title.toLowerCase().includes(query) ? 3 : haystack.includes(query) ? 1 : 0;
                return { item, score };
            })
            .filter(({ score }) => score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, 6)
            .map(({ item }) => item);
    }, [searchQuery]);

    useEffect(() => {
        if (demoAuthBypassEnabled) {
            setIsLoggedIn(true);
            return;
        }

        if (!supabase) return;

        let cancelled = false;
        let idleHandle: number | ReturnType<typeof setTimeout> | null = null;

        const checkSession = () => {
            supabase.auth.getSession().then(({ data }) => {
                if (!cancelled) setIsLoggedIn(Boolean(data.session));
            });
        };

        if ("requestIdleCallback" in window) {
            idleHandle = window.requestIdleCallback(checkSession, { timeout: 1500 });
        } else {
            idleHandle = globalThis.setTimeout(checkSession, 0);
        }

        const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
            setIsLoggedIn(Boolean(session));
        });

        return () => {
            cancelled = true;
            if (idleHandle !== null) {
                if ("cancelIdleCallback" in window) {
                    window.cancelIdleCallback(Number(idleHandle));
                } else {
                    globalThis.clearTimeout(idleHandle);
                }
            }
            listener.subscription.unsubscribe();
        };
    }, [supabase]);

    useEffect(() => {
        if (!mobileMenuOpen) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape") setMobileMenuOpen(false);
        };

        window.addEventListener("keydown", closeOnEscape);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", closeOnEscape);
        };
    }, [mobileMenuOpen]);

    useEffect(() => {
        if (!searchOpen) return;

        const focusTimer = window.requestAnimationFrame(() => {
            searchInputRef.current?.focus();
        });

        return () => window.cancelAnimationFrame(focusTimer);
    }, [searchOpen]);

    const submitSearch = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const firstResult = searchResults[0];
        if (!firstResult) return;
        trackSiteEvent("site_search_submit", { query: searchQuery.trim(), result: firstResult.href });
        setSearchOpen(false);
        setSearchQuery("");
        router.push(firstResult.href);
    };

    return (
        <>
        <nav className="fixed inset-x-0 top-0 z-50 flex h-12 w-full items-center justify-between bg-black site-x-padding">
            <Link href="/" onClick={() => setMobileMenuOpen(false)} className="" aria-label="Nap Code home">
                <h2 className={`${workSans.className} text-lg font-black italic tracking-[-0.1em] text-white`}>NAP</h2>
            </Link>
            <div className="hidden flex-1 items-center gap-7 px-9 text-sm lg:flex">
                {navLinks.map((link) => (
                    <Link key={link.href} href={link.href} className="shrink-0 hover:text-gray-400">
                        {link.label}
                    </Link>
                ))}
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
                <div className="relative hidden h-8 w-6 lg:block">
                    <button
                        type="button"
                        onClick={() => setSearchOpen(true)}
                        className="grid h-8 w-6 place-items-center text-[#979797] transition hover:text-white"
                        aria-label="Open search"
                    >
                        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                            <circle cx="8.5" cy="8.5" r="4.5" />
                            <path d="m12 12 4 4" />
                        </svg>
                    </button>

                    <form
                        onSubmit={submitSearch}
                        className={`absolute right-0 top-0 z-50 transition-all duration-200 ease-out ${
                            searchOpen ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none -translate-y-1 opacity-0"
                        } w-[calc(100vw-2rem)] max-w-64 sm:w-64`}
                    >
                        <label htmlFor="site-search" className="sr-only">Search articles, research, and blogs</label>
                        <div className="flex h-8 w-full items-center gap-2 border-b border-[#979797] bg-black text-white">
                            <input
                                id="site-search"
                                ref={searchInputRef}
                                value={searchQuery}
                                onChange={(event) => setSearchQuery(event.target.value)}
                                placeholder="What's Missing?"
                                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-[#979797]"
                            />
                            <button
                                type="button"
                                tabIndex={-1}
                                onClick={() => {
                                    setSearchOpen(false);
                                    setSearchQuery("");
                                }}
                                className="grid h-6 w-6 place-items-center text-[#979797] transition hover:text-white"
                                aria-label="Close search"
                            >
                                <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                                    <path d="m5 5 10 10" />
                                    <path d="m15 5-10 10" />
                                </svg>
                            </button>
                        </div>

                        {searchOpen ? (
                            <div className="absolute right-0 top-10 w-full overflow-hidden bg-[#101010] p-2 shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
                                {searchResults.length > 0 ? (
                                    searchResults.map((result) => (
                                        <Link
                                            key={`${result.type}-${result.href}-${result.title}`}
                                            href={result.href}
                                            onMouseDown={(event) => event.preventDefault()}
                                            onClick={() => {
                                                trackSiteEvent("site_search_result_click", { query: searchQuery.trim(), result: result.href });
                                                setSearchOpen(false);
                                                setSearchQuery("");
                                            }}
                                            className="block px-3 py-2 transition hover:bg-white/[0.06]"
                                        >
                                            <p className="truncate text-sm text-white">{result.title}</p>
                                            <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#979797]">{result.description}</p>
                                        </Link>
                                    ))
                                ) : (
                                    <p className="px-3 py-3 text-sm text-[#979797]">No matching docs or research was found.</p>
                                )}
                            </div>
                        ) : null}
                    </form>
                </div>

                <Link href={isLoggedIn ? "/dashboard" : loginHref} className="text-nowrap rounded-full bg-[#161616] px-3 py-1.5 text-xs text-white transition hover:bg-[#2b2b2b] sm:px-5 sm:text-sm">
                    {isLoggedIn ? "Dashboard" : "Log in"}
                </Link>

                <button
                    type="button"
                    onClick={() => setMobileMenuOpen((open) => !open)}
                    className="relative z-[70] grid h-8 w-8 place-items-center text-white lg:hidden"
                    aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
                    aria-expanded={mobileMenuOpen}
                >
                    <span className="sr-only">{mobileMenuOpen ? "Close menu" : "Open menu"}</span>
                    <span className="relative block h-4 w-5">
                        <span
                            className={`absolute left-0 top-1.5 h-px w-5 bg-current transition duration-300 ease-out ${
                                mobileMenuOpen ? "translate-y-[3px] rotate-45" : "translate-y-0 rotate-0"
                            }`}
                        />
                        <span
                            className={`absolute left-0 top-3 h-px w-5 bg-current transition duration-300 ease-out ${
                                mobileMenuOpen ? "-translate-y-[3px] -rotate-45" : "translate-y-0 rotate-0"
                            }`}
                        />
                    </span>
                </button>
            </div>

            <div
                className={`fixed inset-0 z-[60] flex flex-col bg-black px-6 pb-8 pt-24 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] lg:hidden ${
                    mobileMenuOpen ? "pointer-events-auto translate-x-0 opacity-100" : "pointer-events-none translate-x-full opacity-0"
                }`}
                aria-hidden={!mobileMenuOpen}
            >
                <div className="flex flex-1 flex-col justify-center gap-2">
                    {navLinks.map((link, index) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            onClick={() => setMobileMenuOpen(false)}
                            className={`block py-5 text-4xl tracking-[-0.04em] text-white transition-all duration-500 ease-out ${
                                mobileMenuOpen ? "translate-x-0 opacity-100" : "translate-x-8 opacity-0"
                            }`}
                            style={{ transitionDelay: mobileMenuOpen ? `${120 + index * 55}ms` : "0ms" }}
                        >
                            {link.label}
                        </Link>
                    ))}
                </div>
            </div>
        </nav>
        <div className="h-12" aria-hidden="true" />
        </>
    );
}
