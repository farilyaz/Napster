"use client";

import AppleSpinner from "@/components/appleSpinner";
import { appendCliAuthParams, isCliAuthParams, markCliLoginCompleted } from "@/lib/auth/cli-browser";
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

            const requestedNext = searchParams.get("next") || "/dashboard";
            const next = requestedNext.startsWith("/") && !requestedNext.startsWith("//") ? requestedNext : "/dashboard";
            const code = searchParams.get("code");
            const errorDescription = searchParams.get("error_description") || searchParams.get("error");
            const cliParams = new URLSearchParams(searchParams.toString());
            const supabase = createSupabaseBrowserClient();
            const redirectToCliApproval = () => {
                if (!isCliAuthParams(cliParams)) return false;

                setMessage("Continuing Nap CLI sign in...");
                const approvalUrl = new URL("/", window.location.origin);
                appendCliAuthParams(approvalUrl, cliParams);
                markCliLoginCompleted(approvalUrl);
                window.location.href = approvalUrl.toString();
                return true;
            };
            const syncProfile = async (accessToken: string) => {
                const response = await fetch("/api/auth/sync-profile", {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${accessToken}`,
                    },
                });

                if (!response.ok) {
                    const result = await response.json();
                    throw new Error(result.error || "Could not sync your profile.");
                }
            };

            if (errorDescription) {
                setHasError(true);
                setMessage(errorDescription);
                return;
            }

            if (code) {
                const { data, error } = await supabase.auth.exchangeCodeForSession(code);

                if (error) {
                    setHasError(true);
                    setMessage(error.message);
                    return;
                }

                const session = data.session || (await supabase.auth.getSession()).data.session;
                if (session?.access_token) {
                    await syncProfile(session.access_token);
                    if (redirectToCliApproval()) return;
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

            await syncProfile(session.access_token);
            if (redirectToCliApproval()) return;
            router.replace(next);
        };

        completeSignIn().catch((error) => {
            setHasError(true);
            setMessage(error instanceof Error ? error.message : "We could not finish signing you in.");
        });
    }, [router, searchParams]);

    return (
        <main className="flex min-h-screen items-center justify-center bg-black px-6 text-white">
            <div className="flex w-full max-w-sm flex-col items-center text-center">
                {!hasError ? (
                    <AppleSpinner label={message} />
                ) : (
                    <>
                        <p className="text-sm text-white/55">{message}</p>
                        <Link href="/" className="mt-5 inline-flex text-sm text-white underline underline-offset-4 transition hover:text-white/70">
                            Back to login
                        </Link>
                    </>
                )}
            </div>
        </main>
    );
}

export default function AuthCallback() {
    return (
        <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-black text-white"><AppleSpinner label="Finishing sign in" /></div>}>
            <AuthCallbackContent />
        </Suspense>
    );
}
