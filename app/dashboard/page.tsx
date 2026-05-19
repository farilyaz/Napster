"use client";

import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

type DashboardUser = {
    email: string;
    name: string;
    avatarUrl?: string;
};

type DashboardTab = "overview" | "settings" | "members" | "usage" | "spending" | "billing" | "invoices";

const tabs: { id: DashboardTab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "settings", label: "Settings" },
    { id: "members", label: "Members" },
    { id: "usage", label: "Usage" },
    { id: "spending", label: "Spending" },
    { id: "billing", label: "Billing" },
    { id: "invoices", label: "Invoices" },
];

const plans = [
    { name: "Free", price: "$0", usage: "1,000 actions", active: true },
    { name: "Pro", price: "$20", usage: "10,000 actions", active: false },
    { name: "Ultra", price: "$100", usage: "100,000 actions", active: false },
];

const monthLabels = ["Jan", "Feb", "Mar", "Apr", "May"];
const dailyUsage = Array.from({ length: 105 }, (_, index) => {
    const value = (index * 7 + (index % 9) * 11) % 96;
    return {
        day: index + 1,
        value,
        level: value === 0 ? 0 : value < 20 ? 1 : value < 45 ? 2 : value < 70 ? 3 : 4,
    };
});

const levelClasses = [
    "bg-[#161b22] border-[#22272e]",
    "bg-[#0e4429] border-[#0e4429]",
    "bg-[#006d32] border-[#006d32]",
    "bg-[#26a641] border-[#26a641]",
    "bg-[#39d353] border-[#39d353]",
];

const dailySummary = [
    { day: "Today", used: "42 actions", tokens: "18.4k tokens" },
    { day: "Yesterday", used: "76 actions", tokens: "31.2k tokens" },
    { day: "Monday", used: "18 actions", tokens: "6.8k tokens" },
    { day: "Sunday", used: "0 actions", tokens: "0 tokens" },
];

export default function DashboardPage() {
    const router = useRouter();
    const [user, setUser] = useState<DashboardUser | null>(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
    const [accountMenuOpen, setAccountMenuOpen] = useState(false);
    const [helpOpen, setHelpOpen] = useState(false);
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
                avatarUrl: sessionUser.user_metadata?.avatar_url,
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
            <main className="min-h-screen bg-[#0d1117] text-white flex items-center justify-center">
                <p className="text-sm text-[#8b949e]">Loading dashboard...</p>
            </main>
        );
    }

    if (!configured) {
        return (
            <main className="min-h-screen bg-[#0d1117] text-white flex items-center justify-center px-6">
                <div className="max-w-md rounded-xl border border-[#30363d] bg-[#161b22] p-8">
                    <h1 className="text-2xl font-medium">Supabase is not configured</h1>
                    <p className="mt-3 text-sm leading-6 text-[#8b949e]">
                        Add your Supabase URL and anon key to use the dashboard.
                    </p>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-[#0d1117] text-[#e6edf3]">
            <div className="grid min-h-screen lg:grid-cols-[264px_1fr]">
                <aside className="flex flex-col border-b border-[#30363d] bg-[#0d1117] px-4 py-4 lg:border-b-0 lg:border-r">
                    <Link href="/" className="flex items-center gap-3 px-2 py-2">
                        <span className="grid h-8 w-8 place-items-center rounded-md bg-[#e6edf3] text-sm font-semibold text-[#0d1117]">N</span>
                        <span className="font-medium">Nap Code</span>
                    </Link>

                    <nav className="mt-6 space-y-1 text-sm">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                className={`block w-full rounded-md px-3 py-2 text-left transition ${
                                    activeTab === tab.id
                                        ? "bg-[#21262d] text-white"
                                        : "text-[#8b949e] hover:bg-[#161b22] hover:text-white"
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </nav>

                    <div className="relative mt-auto pt-6">
                        {accountMenuOpen ? (
                            <div className="absolute bottom-[76px] left-0 right-0 z-20 rounded-xl border border-[#30363d] bg-[#161b22] p-2 shadow-2xl">
                                <div className="px-3 py-2">
                                    <p className="text-sm font-medium text-white">{user?.name}</p>
                                    <p className="mt-0.5 truncate text-xs text-[#8b949e]">{user?.email}</p>
                                </div>
                                <Link href="/pricing" className="block rounded-md px-3 py-2 text-sm text-[#c9d1d9] hover:bg-[#21262d]">
                                    View plans
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => setHelpOpen((value) => !value)}
                                    className="block w-full rounded-md px-3 py-2 text-left text-sm text-[#c9d1d9] hover:bg-[#21262d]"
                                >
                                    Help
                                </button>
                                {helpOpen ? (
                                    <div className="ml-3 border-l border-[#30363d] pl-2">
                                        <Link href="/docs" className="block rounded-md px-3 py-2 text-sm text-[#8b949e] hover:bg-[#21262d] hover:text-white">
                                            Docs
                                        </Link>
                                        <Link href="/enterprise" className="block rounded-md px-3 py-2 text-sm text-[#8b949e] hover:bg-[#21262d] hover:text-white">
                                            Contact us
                                        </Link>
                                    </div>
                                ) : null}
                                <button
                                    type="button"
                                    onClick={signOut}
                                    className="mt-1 block w-full rounded-md px-3 py-2 text-left text-sm text-[#f85149] hover:bg-[#21262d]"
                                >
                                    Logout
                                </button>
                            </div>
                        ) : null}

                        <div className="flex items-center gap-3 rounded-xl border border-[#30363d] bg-[#161b22] p-3">
                            {user?.avatarUrl ? (
                                <img src={user.avatarUrl} alt="Profile" className="h-9 w-9 rounded-full" />
                            ) : (
                                <span className="grid h-9 w-9 place-items-center rounded-full bg-[#30363d] text-sm font-medium uppercase">
                                    {user?.name?.slice(0, 1) || "N"}
                                </span>
                            )}
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium">{user?.name}</p>
                                <p className="text-xs text-[#8b949e]">Free</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setAccountMenuOpen((value) => !value)}
                                className="rounded-md px-2 py-1 text-[#8b949e] hover:bg-[#21262d] hover:text-white"
                                aria-label="Open account menu"
                            >
                                ...
                            </button>
                        </div>
                    </div>
                </aside>

                <section className="px-5 py-5 sm:px-8 lg:px-10">
                    <header className="border-b border-[#30363d] pb-5">
                        <p className="text-sm text-[#8b949e]">Dashboard</p>
                        <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl">
                            {tabs.find((tab) => tab.id === activeTab)?.label}
                        </h1>
                    </header>

                    {activeTab === "overview" ? <OverviewTab /> : null}
                    {activeTab === "settings" ? <SimpleTab title="Settings" rows={["Account email", "Default organization", "CLI authentication", "Notification preferences"]} /> : null}
                    {activeTab === "members" ? <SimpleTab title="Members" rows={["No organization members yet", "Invite members from an organization workspace", "Assign seats after upgrading"]} /> : null}
                    {activeTab === "usage" ? <UsageTab /> : null}
                    {activeTab === "spending" ? <SimpleTab title="Spending" rows={["Current spend: $0", "Monthly limit: Not set", "Overage: Disabled"]} /> : null}
                    {activeTab === "billing" ? <SimpleTab title="Billing" rows={["Plan: Free", "Billing cycle: Monthly", "Next billing date: Not scheduled"]} /> : null}
                    {activeTab === "invoices" ? <SimpleTab title="Invoices" rows={["No invoices yet", "Paid invoices will appear here after checkout"]} /> : null}
                </section>
            </div>
        </main>
    );
}

function OverviewTab() {
    return (
        <div className="mt-6 space-y-6">
            <section className="rounded-xl border border-[#30363d] bg-[#161b22] p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="text-lg font-medium text-white">Usage</h2>
                        <p className="mt-1 text-sm text-[#8b949e]">1,284 actions used this period</p>
                    </div>
                    <div className="text-sm text-[#8b949e]">May 2026</div>
                </div>

                <div className="mt-6 overflow-x-auto">
                    <div className="min-w-[720px]">
                        <div className="mb-2 grid grid-cols-5 text-xs text-[#8b949e]">
                            {monthLabels.map((month) => <span key={month}>{month}</span>)}
                        </div>
                        <div className="grid grid-flow-col grid-rows-7 gap-1">
                            {dailyUsage.map((day) => (
                                <div
                                    key={day.day}
                                    className={`h-3 w-3 rounded-sm border ${levelClasses[day.level]}`}
                                    aria-label={`Day ${day.day}: ${day.value} actions`}
                                />
                            ))}
                        </div>
                        <div className="mt-3 flex items-center justify-end gap-1 text-xs text-[#8b949e]">
                            <span>Less</span>
                            {levelClasses.map((level) => <span key={level} className={`h-3 w-3 rounded-sm border ${level}`} />)}
                            <span>More</span>
                        </div>
                    </div>
                </div>
            </section>

            <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
                <section className="rounded-xl border border-[#30363d] bg-[#161b22] p-5">
                    <h2 className="text-lg font-medium text-white">Daily usage</h2>
                    <div className="mt-4 divide-y divide-[#30363d]">
                        {dailySummary.map((item) => (
                            <div key={item.day} className="flex items-center justify-between gap-4 py-3 text-sm">
                                <span className="text-[#c9d1d9]">{item.day}</span>
                                <span className="text-[#8b949e]">{item.used}</span>
                                <span className="text-[#8b949e]">{item.tokens}</span>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="rounded-xl border border-[#30363d] bg-[#161b22] p-5">
                    <div className="flex items-center justify-between gap-4">
                        <h2 className="text-lg font-medium text-white">Plans</h2>
                        <Link href="/pricing" className="text-sm text-[#58a6ff] hover:underline">View all</Link>
                    </div>
                    <div className="mt-4 space-y-3">
                        {plans.map((plan) => (
                            <div key={plan.name} className="rounded-lg border border-[#30363d] bg-[#0d1117] p-4">
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p className="font-medium text-white">{plan.name}</p>
                                        <p className="mt-1 text-sm text-[#8b949e]">{plan.usage}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm text-white">{plan.price}</p>
                                        {plan.active ? <p className="mt-1 text-xs text-[#3fb950]">Current</p> : null}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </div>
        </div>
    );
}

function UsageTab() {
    return (
        <div className="mt-6 rounded-xl border border-[#30363d] bg-[#161b22] p-5">
            <h2 className="text-lg font-medium text-white">Usage details</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {[
                    ["Actions", "1,284"],
                    ["Tokens", "482k"],
                    ["Security reviews", "18"],
                ].map(([label, value]) => (
                    <div key={label} className="rounded-lg border border-[#30363d] bg-[#0d1117] p-4">
                        <p className="text-sm text-[#8b949e]">{label}</p>
                        <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
                    </div>
                ))}
            </div>
        </div>
    );
}

function SimpleTab({ title, rows }: { title: string; rows: string[] }) {
    return (
        <div className="mt-6 rounded-xl border border-[#30363d] bg-[#161b22] p-5">
            <h2 className="text-lg font-medium text-white">{title}</h2>
            <div className="mt-4 divide-y divide-[#30363d]">
                {rows.map((row) => (
                    <div key={row} className="py-3 text-sm text-[#c9d1d9]">{row}</div>
                ))}
            </div>
        </div>
    );
}
