"use client";

import { trackSiteEvent } from "@/lib/analytics";
import { appendCliAuthParams, cliStatusForSession, currentCliAuthParams, initialCliLoginStatus, isCliAuthParams, markCliLoginStarted, requestCliRedirectUrl, shouldAutoAuthorizeCliLogin, type CliLoginStatus } from "@/lib/auth/cli-browser";
import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { Provider, Session } from "@supabase/supabase-js";
import Link from "next/link";
import { Work_Sans } from "next/font/google";
import { useRouter } from "next/navigation";
import { ChangeEvent, FormEvent, KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";

const otpLength = 6;

const workSans = Work_Sans({
    subsets: ["latin"],
    weight: ["800", "900"],
    style: ["italic"],
});

export default function Login() {
    const router = useRouter();
    const configured = isSupabaseConfigured();
    const isCliLogin = typeof window !== "undefined" && isCliAuthParams(currentCliAuthParams());
    const initialCliStatus = initialCliLoginStatus(isCliLogin, configured);
    const [email, setEmail] = useState("");
    const [otpDigits, setOtpDigits] = useState<string[]>(Array(otpLength).fill(""));
    const [step, setStep] = useState<"email" | "otp">("email");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [cliStatus, setCliStatus] = useState<CliLoginStatus>(initialCliStatus);
    const [activeSession, setActiveSession] = useState<Session | null>(null);
    const [sessionEmail, setSessionEmail] = useState<string | null>(null);
    const [checkingSession, setCheckingSession] = useState(configured);
    const [autoAuthorizingCli, setAutoAuthorizingCli] = useState(false);
    const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

    const supabase = useMemo(() => {
        if (!configured) return null;
        return createSupabaseBrowserClient();
    }, [configured]);

    const otp = otpDigits.join("");
    const isEmailValid = /\S+@\S+\.\S+/.test(email);
    const shouldAutoAuthorize = useCallback(() => shouldAutoAuthorizeCliLogin(isCliLogin, currentCliAuthParams()), [isCliLogin]);
    const authorizeCliSession = useCallback(async (session: Session | null, options?: { automatic?: boolean }) => {
        if (!session) {
            setAutoAuthorizingCli(false);
            setCliStatus("needs_login");
            setMessage("Please sign in before approving Nap CLI.");
            return;
        }

        setAutoAuthorizingCli(Boolean(options?.automatic));
        setCliStatus("authorizing");
        setMessage("");

        try {
            const redirectUrl = await requestCliRedirectUrl(session.access_token, currentCliAuthParams());
            window.location.href = redirectUrl;
        } catch (error) {
            setAutoAuthorizingCli(false);
            setCliStatus("error");
            setMessage(error instanceof Error ? error.message : "Could not authorize Nap CLI.");
        }
    }, []);
    const approveCliLogin = useCallback(async (session = activeSession) => {
        await authorizeCliSession(session);
    }, [activeSession, authorizeCliSession]);

    const useAnotherAccount = async () => {
        if (supabase) {
            await supabase.auth.signOut();
        }

        setLoading(false);
        setActiveSession(null);
        setSessionEmail(null);
        setCliStatus("needs_login");
        setStep("email");
        setOtpDigits(Array(otpLength).fill(""));
        setMessage("");
    };

    useEffect(() => {
        if (!supabase) {
            return;
        }

        supabase.auth.getSession().then(async ({ data }) => {
            setActiveSession(data.session);
            setSessionEmail(data.session?.user.email ?? null);

            if (data.session) {
                if (shouldAutoAuthorize()) {
                    setCheckingSession(false);
                    await authorizeCliSession(data.session, { automatic: true });
                    return;
                }

                const nextCliStatus = cliStatusForSession(isCliLogin, true);
                if (nextCliStatus) {
                    setCliStatus(nextCliStatus);
                    setCheckingSession(false);
                    return;
                }

                router.replace("/dashboard");
                return;
            }

            const nextCliStatus = cliStatusForSession(isCliLogin, false);
            if (nextCliStatus) setCliStatus(nextCliStatus);
            setCheckingSession(false);
        });

        const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
            setActiveSession(session);
            setSessionEmail(session?.user.email ?? null);
            if (session) {
                if (shouldAutoAuthorize()) {
                    setCheckingSession(false);
                    await authorizeCliSession(session, { automatic: true });
                    return;
                }

                const nextCliStatus = cliStatusForSession(isCliLogin, true);
                if (nextCliStatus) {
                    setCliStatus(nextCliStatus);
                    setCheckingSession(false);
                    return;
                }

                router.replace("/dashboard");
                return;
            }

            const nextCliStatus = cliStatusForSession(isCliLogin, false);
            if (nextCliStatus) setCliStatus(nextCliStatus);
        });

        return () => listener.subscription.unsubscribe();
    }, [authorizeCliSession, isCliLogin, router, shouldAutoAuthorize, supabase]);

    useEffect(() => {
        if (step === "otp") {
            otpRefs.current[0]?.focus();
        }
    }, [step]);

    const getCallbackUrl = () => {
        const origin = window.location.origin;
        const callbackUrl = new URL("/auth/callback", origin);
        callbackUrl.searchParams.set("next", "/dashboard");
        appendCliAuthParams(callbackUrl, currentCliAuthParams());
        if (isCliLogin) markCliLoginStarted(callbackUrl);
        return callbackUrl.toString();
    };

    const sendEmailOtp = async (event?: FormEvent<HTMLFormElement>) => {
        event?.preventDefault();
        if (!supabase || !isEmailValid) return;

        setLoading(true);
        setMessage("");
        trackSiteEvent("otp_requested", { email_domain: email.split("@")[1] || "" });

        const { error } = await supabase.auth.signInWithOtp({
            email,
            options: {
                emailRedirectTo: getCallbackUrl(),
                shouldCreateUser: false,
            },
        });

        setLoading(false);

        if (error) {
            trackSiteEvent("otp_request_failed", { reason: "unknown_email" });
            setMessage("No account exists for this email yet. Continue with Google, GitHub, or Microsoft first, then use email OTP for future logins.");
            return;
        }

        trackSiteEvent("otp_sent");
        setOtpDigits(Array(otpLength).fill(""));
        setStep("otp");
        setMessage(`We sent a 6-digit OTP to ${email}.`);
    };

    const verifyEmailOtp = async () => {
        if (!supabase || otp.length !== otpLength) return;

        setLoading(true);
        setMessage("");
        trackSiteEvent("otp_verify_started");

        const { error } = await supabase.auth.verifyOtp({
            email,
            token: otp,
            type: "email",
        });

        setLoading(false);
        if (error) {
            trackSiteEvent("otp_verify_failed", { message: error.message });
            setMessage(error.message);
            return;
        }

        trackSiteEvent("otp_verify_succeeded");
        const session = (await supabase.auth.getSession()).data.session;
        if (session && isCliAuthParams(currentCliAuthParams())) {
            setActiveSession(session);
            setSessionEmail(session.user.email ?? null);
            await authorizeCliSession(session, { automatic: true });
            return;
        }

        window.location.href = "/dashboard";
    };

    const updateOtpDigit = (index: number, value: string) => {
        const digit = value.replace(/\D/g, "").slice(-1);
        const nextDigits = [...otpDigits];
        nextDigits[index] = digit;
        setOtpDigits(nextDigits);

        if (digit && index < otpLength - 1) {
            otpRefs.current[index + 1]?.focus();
        }
    };

    const handleOtpPaste = (value: string) => {
        const digits = value.replace(/\D/g, "").slice(0, otpLength).split("");
        if (!digits.length) return;

        const nextDigits = Array(otpLength).fill("");
        digits.forEach((digit, index) => {
            nextDigits[index] = digit;
        });
        setOtpDigits(nextDigits);
        otpRefs.current[Math.min(digits.length, otpLength - 1)]?.focus();
    };

    const handleOtpKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Backspace" && !otpDigits[index] && index > 0) {
            otpRefs.current[index - 1]?.focus();
        }
    };

    const signInWithProvider = async (provider: Provider) => {
        if (!supabase) return;

        setLoading(true);
        setMessage("");
        trackSiteEvent("oauth_started", { provider });

        const { error } = await supabase.auth.signInWithOAuth({
            provider,
            options: {
                redirectTo: getCallbackUrl(),
                scopes: provider === "azure" ? "email" : undefined,
            },
        });

        if (error) {
            setLoading(false);
            trackSiteEvent("oauth_failed", { provider, message: error.message });
            setMessage(error.message);
        }
    };

    const signOut = async () => {
        if (!supabase) return;
        await supabase.auth.signOut();
        setSessionEmail(null);
        setStep("email");
        setOtpDigits(Array(otpLength).fill(""));
        setMessage("Signed out.");
    };

    if (checkingSession || (isCliLogin && cliStatus === "checking")) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-black text-white">
                <div className="h-8 w-8 animate-spin rounded-full border border-white/15 border-t-white" />
            </main>
        );
    }

    if (isCliLogin && cliStatus === "authorizing" && autoAuthorizingCli) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-black text-white">
                <div className="flex flex-col items-center gap-4">
                    <div className="h-8 w-8 animate-spin rounded-full border border-white/15 border-t-white" />
                    <p className="text-sm font-medium text-white/55">Signing in to Nap...</p>
                </div>
            </main>
        );
    }

    if (isCliLogin && (cliStatus === "needs_approval" || cliStatus === "authorizing" || cliStatus === "error")) {
        return (
            <main className="min-h-screen bg-black text-white flex flex-col items-center">
                <nav className="sticky top-0 z-50 w-full h-12 flex items-center justify-between px-5 bg-black sm:px-10 lg:px-20">
                    <Link href="/" aria-label="Nap Code home">
                        <h2 className={`${workSans.className} text-lg font-black italic tracking-[-0.1em] text-white`}>NAP</h2>
                    </Link>
                </nav>

                <div className="flex w-full max-w-md flex-1 items-center px-5 sm:px-0">
                    <section className="w-full p-7 text-center sm:p-9">
                        <h1 className="text-4xl font-semibold tracking-[-0.04em]">Nap CLI wants to log in</h1>
                        <p className="mt-4 text-sm leading-6 text-white/55">
                            {sessionEmail ? `Signed in as ${sessionEmail}.` : "Approve this browser session to continue in your terminal."}
                        </p>

                        {message ? (
                            <p className="mt-6 rounded-2xl border border-red-500/25 bg-red-500/10 p-4 text-sm text-red-100">{message}</p>
                        ) : null}

                        <div className="mt-8 space-y-3">
                            <button
                                type="button"
                                onClick={() => approveCliLogin()}
                                disabled={cliStatus === "authorizing"}
                                className="w-full rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-black transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {cliStatus === "authorizing" ? "Authorizing..." : cliStatus === "error" ? "Try again" : "Approve"}
                            </button>

                            <button
                                type="button"
                                onClick={useAnotherAccount}
                                disabled={cliStatus === "authorizing"}
                                className="w-full rounded-2xl border border-white/15 bg-white/[0.04] px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                Use another account
                            </button>
                        </div>
                    </section>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-black text-white flex flex-col items-center ">
            <nav className="sticky top-0 z-50 w-full h-12 flex items-center justify-between px-5 bg-black sm:px-10 lg:px-20">
                <Link href="/" aria-label="Nap Code home">
                    <h2 className={`${workSans.className} text-lg font-black italic tracking-[-0.1em] text-white`}>NAP</h2>
                </Link>


            </nav>
            <div className="w-full max-w-md px-5 pt-12 sm:px-0 sm:pt-20">

                <section className="mt-6 rounded-2xl  p-7 shadow-2xl sm:p-9">
                    <div>
                        {step === "otp" ? (
                            <>
                                <h1 className="mt-4 text-4xl font-semibold tracking-[-0.02em]">Enter OTP</h1>
                                <p className="mt-3 text-sm leading-6 text-white/55">
                                    Enter the 6-digit code sent to {email}.
                                </p>
                            </>
                        ) : (
                            <h1 className="mt-4 text-4xl font-bold tracking-[-0.02em]">
                                <span className="block text-[#3D3D3D]">Log in.</span>
                                <span className="block text-white">Start building.</span>
                            </h1>
                        )}
                    </div>

                    {!configured ? (
                        <div className="mt-8 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm leading-6 text-red-100">
                            Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to your env file to enable auth.
                        </div>
                    ) : sessionEmail ? (
                        <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                            <p className="text-sm text-white/50">Signed in as</p>
                            <p className="mt-1 font-medium">{sessionEmail}</p>
                            <button
                                type="button"
                                onClick={signOut}
                                className="mt-5 w-full rounded-2xl border border-white/15 px-4 py-3 text-sm font-medium transition hover:bg-white hover:text-black"
                            >
                                Sign out
                            </button>
                        </div>
                    ) : step === "email" ? (
                        <>
                            <div className="mt-8 space-y-3">
                                <button
                                    type="button"
                                    onClick={() => signInWithProvider("google")}
                                    disabled={loading}
                                    className="flex w-full items-center justify-center rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-black transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    <span className="grid w-56 grid-cols-[1.25rem_1fr] items-center gap-3">
                                        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                                            <path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9c-.3 1.4-1 2.5-2.1 3.2v2.7h3.4c2-1.8 3.4-4.5 3.4-7.9z" />
                                            <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.8l-3.4-2.7c-.9.6-2.1 1-3.9 1-3 0-5.5-2-6.4-4.8H2.1v2.8C3.9 20.3 7.7 23 12 23z" />
                                            <path fill="#FBBC05" d="M5.6 13.7c-.2-.6-.4-1.3-.4-2s.1-1.4.4-2V6.9H2.1C1.4 8.3 1 9.9 1 11.7s.4 3.4 1.1 4.8z" />
                                            <path fill="#EA4335" d="M12 4.9c1.6 0 3.1.6 4.2 1.7l3.1-3.1C17.5 1.8 15 1 12 1 7.7 1 3.9 3.7 2.1 7.7l3.5 2.7C6.5 6.9 9 4.9 12 4.9z" />
                                        </svg>
                                        <span className="text-left">Continue with Google</span>
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => signInWithProvider("github")}
                                    disabled={loading}
                                    className="flex w-full items-center justify-center rounded-2xl border border-white/15 bg-white/[0.04] px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    <span className="grid w-56 grid-cols-[1.25rem_1fr] items-center gap-3">
                                        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
                                            <path d="M12 .8a11.2 11.2 0 0 0-3.5 21.8c.6.1.8-.2.8-.6v-2.1c-3.3.7-4-1.4-4-1.4-.5-1.3-1.3-1.7-1.3-1.7-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 .1.8 2.1 3.4 1.5.1-.8.4-1.3.7-1.6-2.6-.3-5.4-1.3-5.4-5.6 0-1.2.4-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.3 1.2A11.3 11.3 0 0 1 12 6c1 0 2 .1 2.9.4 2.3-1.5 3.3-1.2 3.3-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.9 1.2 3.1 0 4.3-2.8 5.3-5.4 5.6.4.4.8 1.1.8 2.2V22c0 .4.2.7.8.6A11.2 11.2 0 0 0 12 .8Z" />
                                        </svg>
                                        <span className="text-left">Continue with GitHub</span>
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => signInWithProvider("azure")}
                                    disabled={loading}
                                    className="flex w-full items-center justify-center rounded-2xl border border-white/15 bg-white/[0.04] px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    <span className="grid w-56 grid-cols-[1.25rem_1fr] items-center gap-3">
                                        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                                            <path fill="#f25022" d="M2 3h9v9H2z" />
                                            <path fill="#7fba00" d="M13 3h9v9h-9z" />
                                            <path fill="#00a4ef" d="M2 14h9v7H2z" />
                                            <path fill="#ffb900" d="M13 14h9v7h-9z" />
                                        </svg>
                                        <span className="text-left">Continue with Microsoft</span>
                                    </span>
                                </button>
                            </div>

                            <div className="my-7 flex items-center gap-3 text-xs uppercase tracking-[0.2em] text-white/35">
                                <span className="h-px flex-1 bg-white/10" />
                                OR
                                <span className="h-px flex-1 bg-white/10" />
                            </div>

                            <form onSubmit={sendEmailOtp} className="space-y-4">
                                <label className="sr-only" htmlFor="email">Email address</label>
                                <input
                                    id="email"
                                    type="email"
                                    value={email}
                                    onChange={(event) => setEmail(event.target.value)}
                                    placeholder="you@company.com"
                                    required
                                    className="w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-white outline-none transition placeholder:text-white/25 focus:border-white/30"
                                />
                                <button
                                    type="submit"
                                    disabled={loading || !isEmailValid}
                                    className="w-full rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-black transition hover:bg-white/90 disabled:cursor-not-allowed "
                                >
                                    {loading ? "Sending..." : "Continue"}
                                </button>
                                <p className="text-center text-xs leading-5 text-white/35">
                                    By continuing, you agree to our{" "}
                                    <Link href="/tc" className="text-white/55 transition hover:text-white">Terms of Service</Link>
                                    {" "}and{" "}
                                    <Link href="/privacy" className="text-white/55 transition hover:text-white">Privacy Policy</Link>.
                                </p>
                            </form>
                        </>
                    ) : (
                        <div className="mt-8">
                            <div className="grid grid-cols-6 gap-2 sm:gap-3">
                                {otpDigits.map((digit, index) => (
                                    <input
                                        key={index}
                                        ref={(element) => {
                                            otpRefs.current[index] = element;
                                        }}
                                        type="text"
                                        inputMode="numeric"
                                        autoComplete="one-time-code"
                                        maxLength={1}
                                        value={digit}
                                        onChange={(event: ChangeEvent<HTMLInputElement>) => updateOtpDigit(index, event.target.value)}
                                        onPaste={(event) => {
                                            event.preventDefault();
                                            handleOtpPaste(event.clipboardData.getData("text"));
                                        }}
                                        onKeyDown={(event) => handleOtpKeyDown(index, event)}
                                        className="h-13 rounded-2xl border border-white/10 bg-white/[0.04] text-center text-xl font-semibold text-white outline-none transition focus:border-white/40 focus:bg-white/[0.08] sm:h-14"
                                        aria-label={`OTP digit ${index + 1}`}
                                    />
                                ))}
                            </div>

                            <button
                                type="button"
                                onClick={verifyEmailOtp}
                                disabled={loading || otp.length !== otpLength}
                                className="mt-6 w-full rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-black transition hover:bg-white/90 disabled:cursor-not-allowed "
                            >
                                {loading ? "Verifying..." : "Verify OTP"}
                            </button>

                            <div className="mt-5 flex items-center justify-between gap-4 text-sm">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setStep("email");
                                        setOtpDigits(Array(otpLength).fill(""));
                                        setMessage("");
                                    }}
                                    className="text-white/50 transition hover:text-white"
                                >
                                    Change email
                                </button>
                                <button
                                    type="button"
                                    onClick={() => sendEmailOtp()}
                                    disabled={loading}
                                    className="text-white/70 transition hover:text-white disabled:opacity-50"
                                >
                                    Resend code
                                </button>
                            </div>
                        </div>
                    )}

                    {message ? <p className="mt-5 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm text-white/70">{message}</p> : null}
                </section>
            </div>
        </main>
    );
}
