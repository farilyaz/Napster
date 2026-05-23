"use client";

import { assetPath } from "@/lib/assets";
import { trackSiteEvent } from "@/lib/analytics";
import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { siteSearchItems } from "@/lib/site-search";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";

export default function Navbar() {
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [searchOpen, setSearchOpen] = useState(false);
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
        <nav className="sticky top-0 z-50 flex h-12 w-full items-center justify-between bg-black px-20">
            <Link href="/" className="group relative block h-6 w-6" aria-label="Nap Code home">
                <Image src={assetPath("/yop.png")} alt="Nap Code Logo" width={20} height={20} className="absolute inset-0 h-6 w-auto" />
            </Link>
            <div className="space-x-7 text-sm">
                <Link href="/research" className="hover:text-gray-400">Research</Link>
                <Link href="/docs" className="hover:text-gray-400">Docs</Link>
                <Link href="/blogs" className="hover:text-gray-400">Blogs</Link>
                <Link href="/pricing" className="hover:text-gray-400">Pricing</Link>
                <Link href="/enterprise" className="hover:text-gray-400">Enterprise</Link>
            </div>

            <div className="flex items-center gap-3">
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
                        <div className="flex h-8 w-64 items-center gap-2 border-b border-[#979797] bg-black text-white">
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
                            <div className="absolute right-0 top-10 w-72 overflow-hidden rounded-xl bg-[#101010] p-2 shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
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
        </nav>
    );
}
