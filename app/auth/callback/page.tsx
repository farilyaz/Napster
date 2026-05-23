"use client";

import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

function AuthCallbackContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [message, setMessage] = useState("Finishing sign in...");
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
        const completeSignIn = async () => {
            if (!isSupabaseConfigured()) {
                setHasError(true);
                setMessage("Supabase environment variables are missing.");
                return;
            }

            const next = searchParams.get("next") || "/";
            const code = searchParams.get("code");
            const errorDescription = searchParams.get("error_description") || searchParams.get("error");
            const supabase = createSupabaseBrowserClient();

            if (errorDescription) {
                setHasError(true);
                setMessage(errorDescription);
                return;
            }

            if (code) {
                const { error } = await supabase.auth.exchangeCodeForSession(code);

                if (error) {
                    setHasError(true);
                    setMessage(error.message);
                    return;
                }

                router.replace(next);
                return;
            }

            // Some OAuth/email flows return a browser hash instead of a query code.
            // The client reads that session from the URL and stores it locally.
            let session = null;
            let sessionError = null;

            for (let attempt = 0; attempt < 8; attempt += 1) {
                const { data, error } = await supabase.auth.getSession();
                session = data.session;
                sessionError = error;

                if (session || error) break;
                await new Promise((resolve) => window.setTimeout(resolve, 200));
            }

            if (sessionError) {
                setHasError(true);
                setMessage(sessionError.message);
                return;
            }

            if (!session) {
                setHasError(true);
                setMessage("We could not finish signing you in. Please try again from the login page.");
                return;
            }

            router.replace(next);
        };

        completeSignIn();
    }, [router, searchParams]);

    return (
        <main className="flex min-h-screen items-center justify-center bg-black px-6 text-white">
            <div className="w-full max-w-sm">
                <p className="text-sm text-white/55">{message}</p>
                {!hasError ? (
                    <div className="mt-5 space-y-2">
                        <span className="block h-px w-full animate-pulse bg-white/70" />
                        <span className="block h-px w-2/3 animate-pulse bg-white/35 [animation-delay:120ms]" />
                        <span className="block h-px w-1/3 animate-pulse bg-white/20 [animation-delay:240ms]" />
                    </div>
                ) : (
                    <Link href="/login" className="mt-5 inline-flex text-sm text-white underline underline-offset-4 transition hover:text-white/70">
                        Back to login
                    </Link>
                )}
            </div>
        </main>
    );
}

export default function AuthCallback() {
    return (
        <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-black text-sm text-white/55">Finishing sign in...</div>}>
            <AuthCallbackContent />
        </Suspense>
    );
}
