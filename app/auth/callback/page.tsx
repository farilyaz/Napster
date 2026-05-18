"use client";

import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

function AuthCallbackContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [message, setMessage] = useState("Finishing sign in...");

    useEffect(() => {
        const completeSignIn = async () => {
            if (!isSupabaseConfigured()) {
                setMessage("Supabase environment variables are missing.");
                return;
            }

            const code = searchParams.get("code");
            const next = searchParams.get("next") || "/";

            if (!code) {
                setMessage("Missing auth code. Please try signing in again.");
                return;
            }

            const supabase = createSupabaseBrowserClient();
            const { error } = await supabase.auth.exchangeCodeForSession(code);

            if (error) {
                setMessage(error.message);
                return;
            }

            router.replace(next);
        };

        completeSignIn();
    }, [router, searchParams]);

    return (
        <main className="min-h-screen bg-black text-white flex items-center justify-center px-6">
            <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0c0c0c] p-8 text-center shadow-2xl">
                <p className="text-sm uppercase tracking-[0.2em] text-white/40">Nap Auth</p>
                <h1 className="mt-4 text-3xl font-semibold">{message}</h1>
                <Link href="/login" className="mt-8 inline-flex rounded-full bg-white px-5 py-2 text-sm font-medium text-black">
                    Back to login
                </Link>
            </div>
        </main>
    );
}

export default function AuthCallback() {
    return (
        <Suspense fallback={<div className="min-h-screen bg-black text-white flex items-center justify-center">Finishing sign in...</div>}>
            <AuthCallbackContent />
        </Suspense>
    );
}
