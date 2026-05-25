"use client";

import { assetPath } from "@/lib/assets";
import { trackSiteEvent } from "@/lib/analytics";
import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { siteSearchItems } from "@/lib/site-search";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";

const navLinks = [
    { href: "/research", label: "Research" },
    { href: "/docs", label: "Docs" },
    { href: "/blogs", label: "Blogs" },
    { href: "/pricing", label: "Pricing" },
    { href: "/enterprise", label: "Enterprise" },
];

export default function Navbar() {
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [searchOpen, setSearchOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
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
        if (!supabase) return;

        supabase.auth.getSession().then(({ data }) => {
            setIsLoggedIn(Boolean(data.session));
        });

        const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
            setIsLoggedIn(Boolean(session));
        });

        return () => listener.subscription.unsubscribe();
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
        <nav className="sticky top-0 z-50 flex min-h-12 w-full items-center justify-between bg-black px-4 py-3 sm:px-6 lg:h-12 lg:px-20 lg:py-0">
            <Link href="/" onClick={() => setMobileMenuOpen(false)} className="group relative z-[70] block h-6 w-6" aria-label="Nap Code home">
                <Image src={assetPath("/yop.png")} alt="Nap Code Logo" width={20} height={20} className="absolute inset-0 h-6 w-auto" />
            </Link>
            <div className="hidden items-center gap-7 text-sm lg:flex">
                {navLinks.map((link) => (
                    <Link key={link.href} href={link.href} className="shrink-0 hover:text-gray-400">
                        {link.label}
                    </Link>
                ))}
            </div>

            <div className="hidden items-center gap-3 lg:flex">
                <div className="relative h-8 w-6">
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
                        }`}
                    >
                        <label htmlFor="site-search" className="sr-only">Search articles, research, and blogs</label>
                        <div className="flex h-8 w-[calc(100vw-2rem)] max-w-64 items-center gap-2 border-b border-[#979797] bg-black text-white sm:w-64">
                            <input
                                id="site-search"
                                autoFocus={searchOpen}
                                value={searchQuery}
                                onChange={(event) => setSearchQuery(event.target.value)}
                                placeholder="Search articles, research, blogs"
                                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-[#979797]"
                            />
                            <button
                                type="button"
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
                            <div className="absolute right-0 top-10 w-[calc(100vw-2rem)] max-w-72 overflow-hidden rounded-xl bg-[#101010] p-2 shadow-[0_24px_80px_rgba(0,0,0,0.65)] sm:w-72">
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
                                            className="block rounded-lg px-3 py-2 transition hover:bg-white/[0.06]"
                                        >
                                            <div className="flex items-center justify-between gap-3">
                                                <p className="truncate text-sm text-white">{result.title}</p>
                                                <span className="shrink-0 rounded-full bg-[#1E1E1E] px-2 py-0.5 text-[11px] text-[#979797]">{result.type}</span>
                                            </div>
                                            <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#979797]">{result.description}</p>
                                        </Link>
                                    ))
                                ) : (
                                    <p className="px-3 py-3 text-sm text-[#979797]">No matching articles, research, or blogs.</p>
                                )}
                            </div>
                        ) : null}
                    </form>
                </div>

                <Link href={isLoggedIn ? "/dashboard" : "/login"} className="rounded-full bg-[#161616] px-5 py-1.5 text-sm text-white transition hover:bg-[#2b2b2b]">
                    {isLoggedIn ? "Dashboard" : "Log in"}
                </Link>
            </div>

            <button
                type="button"
                onClick={() => setMobileMenuOpen((open) => !open)}
                className="relative z-[70] grid h-9 w-9 place-items-center text-white lg:hidden"
                aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
                aria-expanded={mobileMenuOpen}
            >
                <span className="sr-only">{mobileMenuOpen ? "Close menu" : "Open menu"}</span>
                <span className="relative block h-4 w-6">
                    <span
                        className={`absolute left-0 top-0 h-px w-6 bg-current transition duration-300 ease-out ${
                            mobileMenuOpen ? "translate-y-[7px] rotate-45" : "translate-y-0 rotate-0"
                        }`}
                    />
                    <span
                        className={`absolute left-0 top-[7px] h-px w-6 bg-current transition duration-200 ease-out ${
                            mobileMenuOpen ? "opacity-0" : "opacity-100"
                        }`}
                    />
                    <span
                        className={`absolute left-0 top-[14px] h-px w-6 bg-current transition duration-300 ease-out ${
                            mobileMenuOpen ? "-translate-y-[7px] -rotate-45" : "translate-y-0 rotate-0"
                        }`}
                    />
                </span>
            </button>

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
                            className={`block border-b border-white/10 py-5 text-4xl tracking-[-0.04em] text-white transition-all duration-500 ease-out ${
                                mobileMenuOpen ? "translate-x-0 opacity-100" : "translate-x-8 opacity-0"
                            }`}
                            style={{ transitionDelay: mobileMenuOpen ? `${120 + index * 55}ms` : "0ms" }}
                        >
                            {link.label}
                        </Link>
                    ))}
                </div>

                <Link
                    href={isLoggedIn ? "/dashboard" : "/login"}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`mt-8 inline-flex w-full items-center justify-center rounded-full border border-white/15 bg-white px-5 py-3 text-sm font-medium text-black transition-all duration-500 ease-out hover:bg-[#d9d9d9] ${
                        mobileMenuOpen ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
                    }`}
                    style={{ transitionDelay: mobileMenuOpen ? "430ms" : "0ms" }}
                >
                    {isLoggedIn ? "Dashboard" : "Log in"}
                </Link>
            </div>
        </nav>
    );
}
