"use client";

import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

export default function Navbar() {
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const configured = isSupabaseConfigured();

    const supabase = useMemo(() => {
        if (!configured) return null;
        return createSupabaseBrowserClient();
    }, [configured]);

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

    return (
        <nav className="sticky top-0 z-50 w-full h-12 flex items-center justify-between px-20 bg-black">
            <Link href="/" className="text-lg font-bold">
                <Image src="/logo.png" alt="Nap Code Logo" width={20} height={20} className="inline-block h-5 w-auto" />
            </Link>
            <div className="space-x-7 text-sm">
                <Link href="/research" className="hover:text-gray-400">Research</Link>
                <Link href="/docs" className="hover:text-gray-400">Docs</Link>
                <Link href="/pricing" className="hover:text-gray-400">Pricing</Link>
                <Link href="/enterprise" className="hover:text-gray-400">Enterprise</Link>
                <Link href="/blogs" className="hover:text-gray-400">Blogs</Link>
            </div>

            <div>
                <Link href={isLoggedIn ? "/dashboard" : "/login"} className="rounded-full border border-gray-400 bg-black px-5 py-1 text-sm text-white transition hover:bg-[#161616] ">
                    {isLoggedIn ? "Dashboard" : "Log in"}
                </Link>
            </div>
        </nav>
    );
}
