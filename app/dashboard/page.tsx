"use client";

import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

type DashboardUser = {
    email: string;
    name: string;
};

const usageCards = [
    { label: "Agent actions", value: "0", detail: "Used this month" },
    { label: "Security reviews", value: "0", detail: "Completed this month" },
    { label: "Active projects", value: "1", detail: "Connected workspace" },
];

const quickActions = [
    {
        title: "Install Nap CLI",
        description: "Set up Nap globally and start from any project folder.",
        command: "npm i -g nap-cli",
    },
    {
        title: "Open a project",
        description: "Run Nap from the root of an existing codebase.",
        command: "cd your-project && nap",
    },
    {
        title: "Run a security pass",
        description: "Ask Nap to inspect auth, APIs, payments, and risky diffs.",
        command: "nap \"review this repo for security risks\"",
    },
];

export default function DashboardPage() {
    const router = useRouter();
    const [user, setUser] = useState<DashboardUser | null>(null);
    const [loading, setLoading] = useState(true);
    const configured = isSupabaseConfigured();

    const supabase = useMemo(() => {
        if (!configured) return null;
        return createSupabaseBrowserClient();
    }, [configured]);

    useEffect(() => {
        const loadSession = async () => {
            if (!supabase) {
                setLoading(false);
                return;
            }

            const { data } = await supabase.auth.getSession();
            const sessionUser = data.session?.user;

            if (!sessionUser) {
                router.replace("/login");
                return;
            }

            setUser({
                email: sessionUser.email ?? "user@nap-code.com",
                name: sessionUser.user_metadata?.full_name || sessionUser.email?.split("@")[0] || "Nap user",
            });
            setLoading(false);
        };

        loadSession();
    }, [router, supabase]);

    const signOut = async () => {
        if (!supabase) return;
        await supabase.auth.signOut();
        router.replace("/login");
    };

    if (loading) {
        return (
            <main className="min-h-screen bg-[#050505] text-white flex items-center justify-center">
                <p className="text-sm text-white/50">Loading dashboard...</p>
            </main>
        );
    }

    if (!configured) {
        return (
            <main className="min-h-screen bg-[#050505] text-white flex items-center justify-center px-6">
                <div className="max-w-md rounded-3xl border border-white/10 bg-[#0b0b0b] p-8">
                    <h1 className="text-2xl font-medium">Supabase is not configured</h1>
                    <p className="mt-3 text-sm leading-6 text-white/55">
                        Add your Supabase URL and anon key to use the dashboard.
                    </p>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-[#050505] text-white">
            <div className="grid min-h-screen lg:grid-cols-[260px_1fr]">
                <aside className="border-b border-white/10 bg-[#080808] px-5 py-5 lg:border-b-0 lg:border-r">
                    <Link href="/" className="flex items-center gap-3">
                        <span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-sm font-semibold text-black">N</span>
                        <span className="font-medium">Nap Code</span>
                    </Link>

                    <nav className="mt-8 space-y-1 text-sm">
                        {[
                            "Overview",
                            "Usage",
                            "Projects",
                            "Security",
                            "Billing",
                            "Settings",
                        ].map((item, index) => (
                            <a
                                key={item}
                                href={index === 0 ? "#overview" : `#${item.toLowerCase()}`}
                                className={`block rounded-xl px-3 py-2 transition ${index === 0 ? "bg-white text-black" : "text-white/55 hover:bg-white/5 hover:text-white"}`}
                            >
                                {item}
                            </a>
                        ))}
                    </nav>

                    <div className="mt-10 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                        <p className="text-xs uppercase tracking-[0.18em] text-white/35">Current plan</p>
                        <p className="mt-2 text-lg font-medium">Hobby</p>
                        <Link href="/pricing" className="mt-4 inline-flex rounded-full bg-white px-4 py-2 text-xs font-medium text-black">
                            Upgrade
                        </Link>
                    </div>
                </aside>

                <section className="px-6 py-6 sm:px-8 lg:px-10">
                    <header className="flex flex-col gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <p className="text-sm text-white/45">Dashboard</p>
                            <h1 className="mt-2 text-3xl font-medium tracking-[-0.04em] sm:text-4xl">
                                Welcome back, {user?.name}
                            </h1>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="hidden text-right sm:block">
                                <p className="text-sm text-white/70">{user?.email}</p>
                                <p className="text-xs text-white/35">Website account</p>
                            </div>
                            <button
                                type="button"
                                onClick={signOut}
                                className="rounded-full border border-white/15 px-4 py-2 text-sm text-white/70 transition hover:bg-white hover:text-black"
                            >
                                Sign out
                            </button>
                        </div>
                    </header>

                    <div id="overview" className="mt-8 grid gap-5 lg:grid-cols-3">
                        {usageCards.map((card) => (
                            <article key={card.label} className="rounded-[1.75rem] border border-white/10 bg-[#0b0b0b] p-6">
                                <p className="text-sm text-white/45">{card.label}</p>
                                <p className="mt-4 text-4xl font-medium tracking-[-0.05em]">{card.value}</p>
                                <p className="mt-2 text-sm text-white/40">{card.detail}</p>
                            </article>
                        ))}
                    </div>

                    <div className="mt-5 grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
                        <section className="rounded-[1.75rem] border border-white/10 bg-[#0b0b0b] p-6">
                            <div className="flex items-center justify-between gap-4">
                                <div>
                                    <h2 className="text-xl font-medium">Quick start</h2>
                                    <p className="mt-2 text-sm leading-6 text-white/45">
                                        Your account is ready. Install Nap CLI and start using it from a project folder.
                                    </p>
                                </div>
                                <Link href="/docs" className="rounded-full bg-white px-4 py-2 text-sm font-medium text-black">
                                    Docs
                                </Link>
                            </div>

                            <div className="mt-6 space-y-3">
                                {quickActions.map((action) => (
                                    <div key={action.title} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                                        <h3 className="font-medium">{action.title}</h3>
                                        <p className="mt-1 text-sm leading-6 text-white/45">{action.description}</p>
                                        <pre className="mt-3 overflow-x-auto rounded-xl bg-black px-4 py-3 font-mono text-xs text-white/75">
                                            <code>{action.command}</code>
                                        </pre>
                                    </div>
                                ))}
                            </div>
                        </section>

                        <section className="rounded-[1.75rem] border border-white/10 bg-gradient-to-br from-[#171717] to-[#080808] p-6">
                            <h2 className="text-xl font-medium">Recent activity</h2>
                            <div className="mt-6 space-y-4">
                                {[
                                    "Account created",
                                    "Dashboard enabled",
                                    "Nap CLI setup pending",
                                ].map((item) => (
                                    <div key={item} className="flex gap-3">
                                        <span className="mt-1 h-2.5 w-2.5 rounded-full bg-white" />
                                        <div>
                                            <p className="text-sm text-white/80">{item}</p>
                                            <p className="text-xs text-white/35">Just now</p>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-8 rounded-2xl border border-white/10 bg-black/40 p-4">
                                <h3 className="font-medium">Security posture</h3>
                                <p className="mt-2 text-sm leading-6 text-white/45">
                                    Nap is designed around secure, anti-slop code review. Connect your first project to start using security-focused workflows.
                                </p>
                            </div>
                        </section>
                    </div>
                </section>
            </div>
        </main>
    );
}
