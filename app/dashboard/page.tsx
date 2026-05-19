"use client";

import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";

type DashboardUser = {
    id: string;
    email: string;
    name: string;
    avatarUrl?: string;
};

type DashboardTab = "overview" | "settings" | "members" | "usage" | "spending" | "billing" | "invoices";

type IndividualAccount = {
    plan_slug: string | null;
    subscription_status: string | null;
    included_tokens: number | null;
    purchased_tokens: number | null;
    used_tokens: number | null;
    remaining_tokens: number | null;
    monthly_action_limit: number | null;
    current_period_start: string | null;
    current_period_end: string | null;
    next_billing_at: string | null;
};

type Plan = {
    slug: string;
    name: string;
    price_cents: number;
    currency: string;
    interval: string;
    included_tokens: number;
    monthly_action_limit: number | null;
};

type UsageRollup = {
    usage_date: string;
    input_tokens: number;
    output_tokens: number;
    cached_tokens: number;
    billable_tokens: number;
    cost_cents: number;
    action_count: number;
    security_review_count: number;
};

type Payment = {
    id: string;
    amount_cents: number;
    currency: string;
    status: string;
    provider: string;
    paid_at: string | null;
    created_at: string;
};

type BillingPeriod = {
    id: string;
    period_start: string;
    period_end: string;
    amount_due_cents: number;
    amount_paid_cents: number;
    tokens_included: number;
    tokens_used: number;
    action_count: number;
    status: string;
};

type Organization = {
    id: string;
    name: string;
    slug: string | null;
    seat_count: number;
    plan_slug: string | null;
    subscription_status: string | null;
    metadata: { workspaceType?: string } | null;
    created_at: string;
};

type OrganizationMember = {
    id: string;
    organization_id: string;
    profile_id: string;
    role: string;
    is_active: boolean;
    joined_at: string | null;
    created_at: string;
};

type MemberUsageEvent = {
    organization_member_id: string | null;
    profile_id: string | null;
    billable_tokens: number;
    cost_cents: number;
    created_at: string;
};

type DashboardData = {
    account: IndividualAccount | null;
    plans: Plan[];
    usage: UsageRollup[];
    payments: Payment[];
    billingPeriods: BillingPeriod[];
    organizations: Organization[];
    organizationMembers: OrganizationMember[];
    memberUsageEvents: MemberUsageEvent[];
};

type CalendarDay = {
    key: string;
    label: string;
    date: Date;
    actions: number;
    tokens: number;
    costCents: number;
    level: number;
    inRange: boolean;
};

const tabs: { id: DashboardTab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "settings", label: "Settings" },
    { id: "members", label: "Members" },
    { id: "usage", label: "Usage" },
    { id: "spending", label: "Spending" },
    { id: "billing", label: "Billing" },
    { id: "invoices", label: "Invoices" },
];

const usageLevelClasses = [
    "border-white/10 bg-[#111111]",
    "border-[#12351f] bg-[#12351f]",
    "border-[#1f6f35] bg-[#1f6f35]",
    "border-[#2da84f] bg-[#2da84f]",
    "border-[#43d464] bg-[#43d464]",
];

function formatDateKey(date: Date) {
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, "0");
    const day = `${date.getDate()}`.padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function formatShortDate(value: string | Date) {
    const date = typeof value === "string" ? new Date(`${value}T00:00:00`) : value;
    return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(date);
}

function formatLongDate(value?: string | null) {
    if (!value) return "Not scheduled";
    return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
}

function formatNumber(value?: number | null) {
    return new Intl.NumberFormat("en").format(Number(value || 0));
}

function formatCompactNumber(value?: number | null) {
    return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(Number(value || 0));
}

function formatMoney(cents?: number | null, currency = "USD") {
    return new Intl.NumberFormat("en", {
        style: "currency",
        currency,
        maximumFractionDigits: cents && cents % 100 === 0 ? 0 : 2,
    }).format(Number(cents || 0) / 100);
}

function getPlanLabel(planSlug?: string | null) {
    if (!planSlug || planSlug === "hobby") return "Free";
    return planSlug.slice(0, 1).toUpperCase() + planSlug.slice(1);
}

function createSlug(value: string) {
    const base = value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 42) || "team";

    return `${base}-${Math.random().toString(36).slice(2, 7)}`;
}

function TabIcon({ id }: { id: DashboardTab }) {
    const iconClass = "h-4 w-4 shrink-0";

    if (id === "overview") {
        return (
            <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M4 13.5 12 6l8 7.5" />
                <path d="M6.5 12v7h11v-7" />
            </svg>
        );
    }

    if (id === "settings") {
        return (
            <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M12 8.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7Z" />
                <path d="M19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.5-2.4 1a7 7 0 0 0-2-1.2L14.2 3h-4.4l-.3 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.5 2 1.5A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.5 2 3.5 2.4-1a7 7 0 0 0 2 1.2l.3 2.6h4.4l.3-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.5-2-1.5c.1-.4.1-.8.1-1.2Z" />
            </svg>
        );
    }

    if (id === "members") {
        return (
            <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M8.5 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
                <path d="M15.5 10a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />
                <path d="M3.5 19c.7-3.2 2.5-5 5-5s4.3 1.8 5 5" />
                <path d="M13.5 14.2c2.9.2 4.8 1.9 5.5 4.8" />
            </svg>
        );
    }

    if (id === "usage") {
        return (
            <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M5 19V5" />
                <path d="M5 19h14" />
                <path d="M8.5 16v-5" />
                <path d="M12 16V8" />
                <path d="M15.5 16v-7" />
            </svg>
        );
    }

    if (id === "spending") {
        return (
            <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M12 3v18" />
                <path d="M17 7.5c-.8-1-2.4-1.7-4.3-1.7-2.4 0-4.2 1-4.2 2.7 0 4.2 8.7 1.8 8.7 6.1 0 1.8-1.8 3-4.5 3-2.2 0-4-.8-4.9-2.1" />
            </svg>
        );
    }

    if (id === "billing") {
        return (
            <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <rect x="4" y="5.5" width="16" height="13" rx="2" />
                <path d="M4 10h16" />
                <path d="M8 15h4" />
            </svg>
        );
    }

    return (
        <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M7 3.5h8l3 3V20a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 20V4a.5.5 0 0 1 .5-.5Z" />
            <path d="M15 3.5V7h3.5" />
            <path d="M9 12h6" />
            <path d="M9 15.5h6" />
        </svg>
    );
}

function buildUsageCalendar(usage: UsageRollup[]) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const rangeStart = new Date(today);
    rangeStart.setDate(today.getDate() - 153);

    const start = new Date(rangeStart);
    start.setDate(rangeStart.getDate() - rangeStart.getDay());

    const end = new Date(today);
    const endPadding = 6 - end.getDay();
    end.setDate(today.getDate() + endPadding);

    const usageByDate = new Map(usage.map((item) => [item.usage_date, item]));
    const maxActions = Math.max(0, ...usage.map((item) => Number(item.action_count || 0)));
    const days: CalendarDay[] = [];

    for (const date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
        const key = formatDateKey(date);
        const item = usageByDate.get(key);
        const actions = Number(item?.action_count || 0);
        const tokens = Number(item?.billable_tokens || 0);
        const costCents = Number(item?.cost_cents || 0);
        const inRange = date >= rangeStart && date <= today;
        const level = !inRange || actions === 0 || maxActions === 0
            ? 0
            : actions <= maxActions * 0.25
                ? 1
                : actions <= maxActions * 0.5
                    ? 2
                    : actions <= maxActions * 0.75
                        ? 3
                        : 4;

        days.push({
            key,
            label: new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric" }).format(date),
            date: new Date(date),
            actions,
            tokens,
            costCents,
            level,
            inRange,
        });
    }

    const weeks: CalendarDay[][] = [];
    for (let index = 0; index < days.length; index += 7) {
        weeks.push(days.slice(index, index + 7));
    }

    const monthLabels = weeks.map((week, index) => {
        const firstInMonth = week.find((day) => day.inRange && day.date.getDate() <= 7);
        if (!firstInMonth) return "";
        const label = new Intl.DateTimeFormat("en", { month: "short" }).format(firstInMonth.date);
        const previousLabels = weeks.slice(0, index).map((previousWeek) => {
            const previousMonth = previousWeek.find((day) => day.inRange && day.date.getDate() <= 7);
            return previousMonth ? new Intl.DateTimeFormat("en", { month: "short" }).format(previousMonth.date) : "";
        });
        return previousLabels.includes(label) ? "" : label;
    });

    return { weeks, monthLabels };
}

function getRecentDailyUsage(usage: UsageRollup[], days = 7) {
    const usageByDate = new Map(usage.map((item) => [item.usage_date, item]));
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return Array.from({ length: days }, (_, index) => {
        const date = new Date(today);
        date.setDate(today.getDate() - index);
        const key = formatDateKey(date);
        const item = usageByDate.get(key);

        return {
            key,
            label: index === 0 ? "Today" : index === 1 ? "Yesterday" : formatShortDate(date),
            actions: Number(item?.action_count || 0),
            tokens: Number(item?.billable_tokens || 0),
            costCents: Number(item?.cost_cents || 0),
        };
    });
}

export default function DashboardPage() {
    const router = useRouter();
    const [user, setUser] = useState<DashboardUser | null>(null);
    const [dashboardData, setDashboardData] = useState<DashboardData>({
        account: null,
        plans: [],
        usage: [],
        payments: [],
        billingPeriods: [],
        organizations: [],
        organizationMembers: [],
        memberUsageEvents: [],
    });
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");
    const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
    const [accountMenuOpen, setAccountMenuOpen] = useState(false);
    const [helpOpen, setHelpOpen] = useState(false);
    const configured = isSupabaseConfigured();

    const supabase = useMemo(() => {
        if (!configured) return null;
        return createSupabaseBrowserClient();
    }, [configured]);

    useEffect(() => {
        const loadDashboard = async () => {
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
                id: sessionUser.id,
                email: sessionUser.email ?? "user@nap-code.com",
                name: sessionUser.user_metadata?.full_name || sessionUser.email?.split("@")[0] || "Nap user",
                avatarUrl: sessionUser.user_metadata?.avatar_url,
            });

            const today = new Date();
            const usageStart = new Date(today);
            usageStart.setDate(today.getDate() - 180);

            const [accountResult, plansResult, usageResult, paymentsResult, billingResult, organizationsResult, membersResult, memberUsageResult] = await Promise.all([
                supabase
                    .from("individual_accounts")
                    .select("plan_slug, subscription_status, included_tokens, purchased_tokens, used_tokens, remaining_tokens, monthly_action_limit, current_period_start, current_period_end, next_billing_at")
                    .eq("profile_id", sessionUser.id)
                    .maybeSingle(),
                supabase
                    .from("plans")
                    .select("slug, name, price_cents, currency, interval, included_tokens, monthly_action_limit")
                    .eq("account_kind", "individual")
                    .order("price_cents", { ascending: true }),
                supabase
                    .from("usage_rollups_daily")
                    .select("usage_date, input_tokens, output_tokens, cached_tokens, billable_tokens, cost_cents, action_count, security_review_count")
                    .eq("profile_id", sessionUser.id)
                    .gte("usage_date", formatDateKey(usageStart))
                    .order("usage_date", { ascending: true }),
                supabase
                    .from("payments")
                    .select("id, amount_cents, currency, status, provider, paid_at, created_at")
                    .eq("profile_id", sessionUser.id)
                    .order("created_at", { ascending: false })
                    .limit(12),
                supabase
                    .from("billing_periods")
                    .select("id, period_start, period_end, amount_due_cents, amount_paid_cents, tokens_included, tokens_used, action_count, status")
                    .eq("profile_id", sessionUser.id)
                    .order("period_start", { ascending: false })
                    .limit(12),
                supabase
                    .from("organizations")
                    .select("id, name, slug, seat_count, plan_slug, subscription_status, metadata, created_at")
                    .order("created_at", { ascending: false }),
                supabase
                    .from("organization_members")
                    .select("id, organization_id, profile_id, role, is_active, joined_at, created_at")
                    .order("created_at", { ascending: false }),
                supabase
                    .from("usage_events")
                    .select("organization_member_id, profile_id, billable_tokens, cost_cents, created_at")
                    .gte("created_at", usageStart.toISOString())
                    .not("organization_id", "is", null),
            ]);

            const errors = [
                accountResult.error,
                plansResult.error,
                usageResult.error,
                paymentsResult.error,
                billingResult.error,
                organizationsResult.error,
                membersResult.error,
                memberUsageResult.error,
            ].filter(Boolean);
            if (errors.length > 0) {
                setErrorMessage(errors[0]?.message || "Could not load dashboard data.");
            }

            setDashboardData({
                account: accountResult.data as IndividualAccount | null,
                plans: (plansResult.data || []) as Plan[],
                usage: (usageResult.data || []) as UsageRollup[],
                payments: (paymentsResult.data || []) as Payment[],
                billingPeriods: (billingResult.data || []) as BillingPeriod[],
                organizations: (organizationsResult.data || []) as Organization[],
                organizationMembers: (membersResult.data || []) as OrganizationMember[],
                memberUsageEvents: (memberUsageResult.data || []) as MemberUsageEvent[],
            });
            setLoading(false);
        };

        loadDashboard();
    }, [router, supabase]);

    const signOut = async () => {
        if (!supabase) return;
        await supabase.auth.signOut();
        router.replace("/login");
    };

    const createWorkspace = async (name: string, workspaceType: "team" | "organization") => {
        if (!supabase || !user) {
            return { ok: false, error: "You need to be logged in before creating a workspace." };
        }

        const cleanName = name.trim();
        if (cleanName.length < 2) {
            return { ok: false, error: "Name must be at least 2 characters." };
        }

        const { data: organization, error: organizationError } = await supabase
            .from("organizations")
            .insert({
                name: cleanName,
                slug: createSlug(cleanName),
                admin_profile_id: user.id,
                billing_email: user.email,
                seat_count: 1,
                plan_slug: "enterprise",
                subscription_status: "incomplete",
                metadata: { workspaceType },
            })
            .select("id, name, slug, seat_count, plan_slug, subscription_status, metadata, created_at")
            .single();

        if (organizationError || !organization) {
            return { ok: false, error: organizationError?.message || "Could not create workspace." };
        }

        const { data: member, error: memberError } = await supabase
            .from("organization_members")
            .insert({
                organization_id: organization.id,
                profile_id: user.id,
                role: "owner",
                is_active: true,
                joined_at: new Date().toISOString(),
            })
            .select("id, organization_id, profile_id, role, is_active, joined_at, created_at")
            .single();

        if (memberError) {
            return { ok: false, error: memberError.message };
        }

        setDashboardData((current) => ({
            ...current,
            organizations: [organization as Organization, ...current.organizations],
            organizationMembers: member ? [member as OrganizationMember, ...current.organizationMembers] : current.organizationMembers,
        }));

        return { ok: true };
    };

    const updateAccountName = async (name: string) => {
        if (!supabase || !user) {
            return { ok: false, error: "You need to be logged in before changing your account name." };
        }

        const cleanName = name.trim();
        if (cleanName.length < 2) {
            return { ok: false, error: "Account name must be at least 2 characters." };
        }

        const { error: authError } = await supabase.auth.updateUser({
            data: {
                full_name: cleanName,
                name: cleanName,
            },
        });

        if (authError) {
            return { ok: false, error: authError.message };
        }

        const { error: profileError } = await supabase
            .from("profiles")
            .update({ full_name: cleanName })
            .eq("id", user.id);

        if (profileError) {
            return { ok: false, error: profileError.message };
        }

        setUser((current) => current ? { ...current, name: cleanName } : current);
        return { ok: true };
    };

    const currentPlan = dashboardData.account?.plan_slug || "hobby";
    const subscriptionTier = getPlanLabel(currentPlan);

    if (loading) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-black text-white">
                <p className="text-sm text-[#8a8a8a]">Loading dashboard...</p>
            </main>
        );
    }

    if (!configured) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-black px-6 text-white">
                <div className="max-w-md rounded-xl border border-white/10 bg-[#0b0b0b] p-8">
                    <h1 className="text-2xl font-medium">Supabase is not configured</h1>
                    <p className="mt-3 text-sm leading-6 text-[#8a8a8a]">
                        Add your Supabase URL and anon key to use the dashboard.
                    </p>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-black text-white">
            <div className="min-h-screen lg:pl-[268px]">
                <aside className="flex flex-col border-b border-white/10 bg-black px-5 py-5 lg:fixed lg:inset-y-0 lg:left-0 lg:w-[268px] lg:border-b-0 lg:border-r">
                    <Link href="/" className="flex w-max items-center gap-2 rounded-lg px-3 py-1.5 text-sm text-[#d7d7d7] transition hover:bg-white/[0.06] hover:text-white">
                        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                            <path d="M12.5 5 7.5 10l5 5" />
                            <path d="M8 10h8" />
                        </svg>
                        <span>Go back</span>
                    </Link>

                    <nav className="mt-8 space-y-1 text-sm">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex w-full items-center gap-3 rounded-lg px-4 py-2 text-left transition ${
                                    activeTab === tab.id
                                        ? "bg-[#1E1E1E] text-white"
                                        : "text-[#9a9a9a] hover:bg-white/[0.06] hover:text-white"
                                }`}
                            >
                                <TabIcon id={tab.id} />
                                {tab.label}
                            </button>
                        ))}
                    </nav>

                    <div className="relative mt-auto pt-6">
                        {accountMenuOpen ? (
                            <div className="absolute bottom-[82px] left-0 right-0 z-20 rounded-xl border border-white/10 bg-[#101010] p-2 shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
                                <div className="px-3 py-2">
                                    <p className="text-sm font-medium text-white">{user?.name}</p>
                                    <p className="mt-0.5 truncate text-xs text-[#8a8a8a]">{user?.email}</p>
                                </div>
                                <Link href="/pricing" className="block rounded-xl px-3 py-2 text-sm text-[#d7d7d7] hover:bg-white/[0.06]">
                                    View plans
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => setHelpOpen((value) => !value)}
                                    className="block w-full rounded-xl px-3 py-2 text-left text-sm text-[#d7d7d7] hover:bg-white/[0.06]"
                                >
                                    Help
                                </button>
                                {helpOpen ? (
                                    <div className="ml-3 border-l border-white/10 pl-2">
                                        <Link href="/docs" className="block rounded-xl px-3 py-2 text-sm text-[#8a8a8a] hover:bg-white/[0.06] hover:text-white">
                                            Docs
                                        </Link>
                                        <Link href="/enterprise" className="block rounded-xl px-3 py-2 text-sm text-[#8a8a8a] hover:bg-white/[0.06] hover:text-white">
                                            Contact us
                                        </Link>
                                    </div>
                                ) : null}
                                <button
                                    type="button"
                                    onClick={signOut}
                                    className="mt-1 block w-full rounded-xl px-3 py-2 text-left text-sm text-[#ff7777] hover:bg-white/[0.06]"
                                >
                                    Logout
                                </button>
                            </div>
                        ) : null}

                        <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0b0b0b] p-3">
                            {user?.avatarUrl ? (
                                <img src={user.avatarUrl} alt="Profile" className="h-9 w-9 rounded-full object-cover" />
                            ) : (
                                <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-sm font-medium uppercase text-black">
                                    {user?.name?.slice(0, 1) || "N"}
                                </span>
                            )}
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium">{user?.name}</p>
                                <p className="text-xs text-[#8a8a8a]">{subscriptionTier}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setAccountMenuOpen((value) => !value)}
                                className="rounded-full px-2 py-1 text-[#8a8a8a] hover:bg-white/[0.06] hover:text-white"
                                aria-label="Open account menu"
                            >
                                ...
                            </button>
                        </div>
                    </div>
                </aside>

                <section className="px-5 py-6 sm:px-8 lg:px-10">
                    <header className="border-b border-white/10 pb-6">
                        <p className="text-sm text-[#8a8a8a]">Dashboard</p>
                        <h1 className="mt-2 text-3xl font-medium tracking-[-0.04em] text-white sm:text-4xl">
                            {tabs.find((tab) => tab.id === activeTab)?.label}
                        </h1>
                        {errorMessage ? (
                            <p className="mt-4 rounded-xl border border-white/10 bg-[#0b0b0b] p-4 text-sm text-[#d7d7d7]">
                                {errorMessage}
                            </p>
                        ) : null}
                    </header>

                    {activeTab === "overview" ? <OverviewTab data={dashboardData} currentPlan={currentPlan} /> : null}
                    {activeTab === "settings" ? <SettingsTab user={user} account={dashboardData.account} onUpdateName={updateAccountName} /> : null}
                    {activeTab === "members" ? (
                        <MembersTab
                            user={user}
                            organizations={dashboardData.organizations}
                            organizationMembers={dashboardData.organizationMembers}
                            memberUsageEvents={dashboardData.memberUsageEvents}
                            onCreateWorkspace={createWorkspace}
                        />
                    ) : null}
                    {activeTab === "usage" ? <UsageTab usage={dashboardData.usage} account={dashboardData.account} /> : null}
                    {activeTab === "spending" ? <SpendingTab payments={dashboardData.payments} usage={dashboardData.usage} /> : null}
                    {activeTab === "billing" ? <BillingTab account={dashboardData.account} billingPeriods={dashboardData.billingPeriods} /> : null}
                    {activeTab === "invoices" ? <InvoicesTab payments={dashboardData.payments} /> : null}
                </section>
            </div>
        </main>
    );
}

function OverviewTab({ data, currentPlan }: { data: DashboardData; currentPlan: string }) {
    const totalActions = data.usage.reduce((sum, item) => sum + Number(item.action_count || 0), 0);
    const totalTokens = data.usage.reduce((sum, item) => sum + Number(item.billable_tokens || 0), 0);
    const totalCost = data.usage.reduce((sum, item) => sum + Number(item.cost_cents || 0), 0);
    const currentPlanData = data.plans.find((plan) => plan.slug === currentPlan);

    return (
        <div className="mt-6 space-y-6">
            <div className="grid gap-3 md:grid-cols-3">
                <MetricCard label="Actions this period" value={formatNumber(totalActions)} />
                <MetricCard label="Billable tokens" value={formatCompactNumber(totalTokens)} />
                <MetricCard label="Tracked spend" value={formatMoney(totalCost)} />
            </div>

            <UsageCalendar usage={data.usage} />

            <div className="grid gap-6 xl:grid-cols-[1fr_390px]">
                <section className="rounded-xl border border-white/10 bg-[#0b0b0b] p-5">
                    <h2 className="text-lg font-medium text-white">Daily usage</h2>
                    <div className="mt-4 divide-y divide-white/10">
                        {getRecentDailyUsage(data.usage).map((item) => (
                            <div key={item.key} className="grid grid-cols-[1fr_auto_auto] items-center gap-4 py-3 text-sm">
                                <span className="text-[#d7d7d7]">{item.label}</span>
                                <span className="text-[#8a8a8a]">{formatNumber(item.actions)} actions</span>
                                <span className="text-[#8a8a8a]">{formatCompactNumber(item.tokens)} tokens</span>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="rounded-xl border border-white/10 bg-[#0b0b0b] p-5">
                    <div className="flex items-center justify-between gap-4">
                        <h2 className="text-lg font-medium text-white">Plans</h2>
                        <Link href="/pricing" className="text-sm text-[#d7d7d7] hover:text-white">View all</Link>
                    </div>
                    <div className="mt-4 space-y-3">
                        {data.plans.length > 0 ? data.plans.map((plan) => (
                            <div key={plan.slug} className="rounded-xl border border-white/10 bg-black p-4">
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p className="font-medium text-white">{plan.slug === "hobby" ? "Free" : plan.name}</p>
                                        <p className="mt-1 text-sm text-[#8a8a8a]">
                                            {plan.monthly_action_limit ? `${formatNumber(plan.monthly_action_limit)} actions` : "Custom usage"}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm text-white">{formatMoney(plan.price_cents, plan.currency)}</p>
                                        {plan.slug === currentPlan ? <p className="mt-1 text-xs text-white/55">Current</p> : null}
                                    </div>
                                </div>
                            </div>
                        )) : (
                            <EmptyState text="No plans found in Supabase." />
                        )}
                    </div>
                    {currentPlanData ? (
                        <p className="mt-4 text-xs text-[#8a8a8a]">
                            Current allowance: {formatCompactNumber(currentPlanData.included_tokens)} tokens per {currentPlanData.interval}.
                        </p>
                    ) : null}
                </section>
            </div>
        </div>
    );
}

function UsageCalendar({ usage }: { usage: UsageRollup[] }) {
    const { weeks, monthLabels } = buildUsageCalendar(usage);
    const hasUsage = usage.some((item) => Number(item.action_count || 0) > 0);

    return (
        <section className="rounded-xl border border-white/10 bg-[#0b0b0b] p-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-lg font-medium text-white">Usage over time</h2>
                    <p className="mt-1 text-sm text-[#8a8a8a]">Daily actions tracked from Supabase usage rollups.</p>
                </div>
                <div className="text-sm text-[#8a8a8a]">Last 5 months</div>
            </div>

            <div className="mt-6 overflow-x-auto pb-1">
                <div className="inline-block min-w-max">
                    <div className="mb-2 ml-8 flex gap-1 text-xs text-[#8a8a8a]">
                        {monthLabels.map((month, index) => (
                            <span key={`${month}-${index}`} className="w-3 text-left">{month}</span>
                        ))}
                    </div>
                    <div className="flex gap-2">
                        <div className="grid grid-rows-7 gap-1.5 pt-[1px] text-[11px] leading-3 text-[#8a8a8a]">
                            <span />
                            <span>Mon</span>
                            <span />
                            <span>Wed</span>
                            <span />
                            <span>Fri</span>
                            <span />
                        </div>
                        <div className="flex gap-1.5">
                            {weeks.map((week, weekIndex) => (
                                <div key={weekIndex} className="grid grid-rows-7 gap-1.5">
                                    {week.map((day) => (
                                        <div
                                            key={day.key}
                                            className={`h-3 w-3 rounded-sm border ${usageLevelClasses[day.level]} ${day.inRange ? "" : "opacity-25"}`}
                                            aria-label={`${day.label}: ${day.actions} actions, ${day.tokens} tokens`}
                                        />
                                    ))}
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="mt-4 flex items-center justify-end gap-1.5 text-xs text-[#8a8a8a]">
                        <span>Less</span>
                        {usageLevelClasses.map((level) => <span key={level} className={`h-3 w-3 rounded-sm border ${level}`} />)}
                        <span>More</span>
                    </div>
                </div>
            </div>

            {!hasUsage ? (
                <p className="mt-4 rounded-xl border border-white/10 bg-black p-4 text-sm text-[#8a8a8a]">
                    No CLI usage has been recorded for this account yet. Once Nap CLI writes usage events, this grid will fill from Supabase.
                </p>
            ) : null}
        </section>
    );
}

function UsageTab({ usage, account }: { usage: UsageRollup[]; account: IndividualAccount | null }) {
    const totalInput = usage.reduce((sum, item) => sum + Number(item.input_tokens || 0), 0);
    const totalOutput = usage.reduce((sum, item) => sum + Number(item.output_tokens || 0), 0);
    const totalCached = usage.reduce((sum, item) => sum + Number(item.cached_tokens || 0), 0);
    const totalReviews = usage.reduce((sum, item) => sum + Number(item.security_review_count || 0), 0);

    return (
        <div className="mt-6 space-y-6">
            <div className="grid gap-3 sm:grid-cols-4">
                <MetricCard label="Input tokens" value={formatCompactNumber(totalInput)} />
                <MetricCard label="Output tokens" value={formatCompactNumber(totalOutput)} />
                <MetricCard label="Cached tokens" value={formatCompactNumber(totalCached)} />
                <MetricCard label="Security reviews" value={formatNumber(totalReviews)} />
            </div>
            <UsageCalendar usage={usage} />
            <section className="rounded-xl border border-white/10 bg-[#0b0b0b] p-5">
                <h2 className="text-lg font-medium text-white">Token balance</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <MetricCard label="Included" value={formatCompactNumber(account?.included_tokens)} />
                    <MetricCard label="Used" value={formatCompactNumber(account?.used_tokens)} />
                    <MetricCard label="Remaining" value={formatCompactNumber(account?.remaining_tokens)} />
                </div>
            </section>
        </div>
    );
}

function SettingsTab({
    user,
    account,
    onUpdateName,
}: {
    user: DashboardUser | null;
    account: IndividualAccount | null;
    onUpdateName: (name: string) => Promise<{ ok: boolean; error?: string }>;
}) {
    const [accountName, setAccountName] = useState(user?.name || "");
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");

    useEffect(() => {
        setAccountName(user?.name || "");
    }, [user?.name]);

    const submitName = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setMessage("");
        setSaving(true);

        const result = await onUpdateName(accountName);
        setSaving(false);

        if (!result.ok) {
            setMessage(result.error || "Could not update account name.");
            return;
        }

        setMessage("Account name updated.");
    };

    return (
        <section className="mt-6 rounded-xl border border-white/10 bg-[#0b0b0b] p-5">
            <h2 className="text-lg font-medium text-white">Settings</h2>

            <form onSubmit={submitName} className="mt-5 border-b border-white/10 pb-5">
                <label htmlFor="account-name" className="text-sm font-medium text-white">Account name</label>
                <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                    <input
                        id="account-name"
                        value={accountName}
                        onChange={(event) => setAccountName(event.target.value)}
                        className="min-h-10 flex-1 rounded-lg border border-white/10 bg-black px-3 py-2 text-sm text-white outline-none transition placeholder:text-[#5f5f5f] focus:border-white/30"
                    />
                    <button
                        type="submit"
                        disabled={saving || accountName.trim() === (user?.name || "").trim()}
                        className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-[#d9d9d9] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {saving ? "Saving..." : "Save name"}
                    </button>
                </div>
                {message ? <p className="mt-3 text-sm text-[#8a8a8a]">{message}</p> : null}
            </form>

            <div className="divide-y divide-white/10">
                <div className="grid gap-1 py-4 text-sm sm:grid-cols-[220px_1fr]">
                    <span className="text-[#8a8a8a]">Account email</span>
                    <span className="text-[#d7d7d7]">{user?.email || "Not available"}</span>
                </div>
                <div className="grid gap-3 py-4 text-sm sm:grid-cols-[220px_1fr] sm:items-center">
                    <span className="text-[#8a8a8a]">Plan</span>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <span className="text-[#d7d7d7]">{getPlanLabel(account?.plan_slug)}</span>
                        <Link
                            href="/pricing"
                            className="inline-flex w-max items-center justify-center rounded-lg bg-[#1E1E1E] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#2a2a2a]"
                        >
                            Check out plans
                        </Link>
                    </div>
                </div>
                <div className="grid gap-1 py-4 text-sm sm:grid-cols-[220px_1fr]">
                    <span className="text-[#8a8a8a]">Subscription</span>
                    <span className="text-[#d7d7d7]">{account?.subscription_status || "Not active"}</span>
                </div>
            </div>
        </section>
    );
}

function MembersTab({
    user,
    organizations,
    organizationMembers,
    memberUsageEvents,
    onCreateWorkspace,
}: {
    user: DashboardUser | null;
    organizations: Organization[];
    organizationMembers: OrganizationMember[];
    memberUsageEvents: MemberUsageEvent[];
    onCreateWorkspace: (name: string, workspaceType: "team" | "organization") => Promise<{ ok: boolean; error?: string }>;
}) {
    const [workspaceType, setWorkspaceType] = useState<"team" | "organization">("team");
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [workspaceName, setWorkspaceName] = useState("");
    const [message, setMessage] = useState("");
    const [creating, setCreating] = useState(false);
    const benefits = [
        ["Team Management", "Invite members, manage roles, and control access"],
        ["Usage Analytics", "Track team usage and optimize your subscription"],
        ["Admin Controls", "Centralized billing and privacy mode controls"],
        ["Rules & Commands", "Share rules and commands across your team"],
    ];
    const usageByMember = memberUsageEvents.reduce((map, event) => {
        const key = event.organization_member_id || event.profile_id || "";
        if (!key) return map;
        const current = map.get(key) || { tokens: 0, costCents: 0, events: 0 };
        map.set(key, {
            tokens: current.tokens + Number(event.billable_tokens || 0),
            costCents: current.costCents + Number(event.cost_cents || 0),
            events: current.events + 1,
        });
        return map;
    }, new Map<string, { tokens: number; costCents: number; events: number }>());
    const organizationById = new Map(organizations.map((organization) => [organization.id, organization]));
    const workspaceLabel = workspaceType === "team" ? "team" : "organization";

    const submitTeam = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setMessage("");
        setCreating(true);

        const result = await onCreateWorkspace(workspaceName, workspaceType);
        setCreating(false);

        if (!result.ok) {
            setMessage(result.error || "Could not create workspace.");
            return;
        }

        setWorkspaceName("");
        setShowCreateForm(false);
        setMessage(`${workspaceType === "team" ? "Team" : "Organization"} created. You are the owner.`);
    };

    return (
        <div className="mt-6 space-y-6">
            <section className="rounded-xl border border-white/10 bg-[#0b0b0b] p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <h2 className="text-lg font-medium text-white">Team and organization management</h2>
                        <p className="mt-1 max-w-2xl text-sm leading-6 text-[#8a8a8a]">
                            Create a team or organization when you want shared seats, access controls, and organization-level usage for Nap CLI.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                setWorkspaceType("team");
                                setShowCreateForm(true);
                            }}
                            className="inline-flex items-center justify-center rounded-lg bg-[#1E1E1E] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#2a2a2a]"
                        >
                            Create team
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setWorkspaceType("organization");
                                setShowCreateForm(true);
                            }}
                            className="inline-flex items-center justify-center rounded-lg border border-white/10 bg-black px-4 py-2 text-sm font-medium text-white transition hover:bg-white hover:text-black"
                        >
                            Create organization
                        </button>
                    </div>
                </div>

                {showCreateForm ? (
                    <form onSubmit={submitTeam} className="mt-5 rounded-xl border border-white/10 bg-black p-4">
                        <label htmlFor="workspace-name" className="text-sm font-medium text-white">
                            {workspaceType === "team" ? "Team name" : "Organization name"}
                        </label>
                        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                            <input
                                id="workspace-name"
                                value={workspaceName}
                                onChange={(event) => setWorkspaceName(event.target.value)}
                                placeholder={workspaceType === "team" ? "Acme Engineering" : "Acme Inc"}
                                className="min-h-10 flex-1 rounded-lg border border-white/10 bg-[#0b0b0b] px-3 py-2 text-sm text-white outline-none transition placeholder:text-[#5f5f5f] focus:border-white/30"
                            />
                            <button
                                type="submit"
                                disabled={creating}
                                className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-[#d9d9d9] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {creating ? "Creating..." : `Create ${workspaceLabel}`}
                            </button>
                        </div>
                    </form>
                ) : null}

                {message ? (
                    <p className="mt-4 rounded-xl border border-white/10 bg-black p-4 text-sm text-[#d7d7d7]">{message}</p>
                ) : null}

                {organizations.length > 0 ? (
                    <div className="mt-5 divide-y divide-white/10">
                        {organizations.map((organization) => (
                            <div key={organization.id} className="grid gap-2 py-4 text-sm sm:grid-cols-[1fr_auto_auto] sm:items-center">
                                <div>
                                    <p className="font-medium text-white">{organization.name}</p>
                                    <p className="mt-1 text-xs text-[#8a8a8a]">
                                        {organization.metadata?.workspaceType === "organization" ? "Organization" : "Team"} · {organization.slug || "No slug"}
                                    </p>
                                </div>
                                <span className="text-[#8a8a8a]">{organization.seat_count} seat{organization.seat_count === 1 ? "" : "s"}</span>
                                <span className="text-[#8a8a8a]">{organization.subscription_status || "Not active"}</span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <EmptyState text="No teams have been created yet." />
                )}
            </section>

            <section className="rounded-xl border border-white/10 bg-[#0b0b0b] p-5">
                <h2 className="text-lg font-medium text-white">Members added</h2>
                <p className="mt-1 text-sm text-[#8a8a8a]">Member rows and usage are loaded from Supabase organization tables.</p>
                {organizationMembers.length > 0 ? (
                    <div className="mt-5 overflow-x-auto">
                        <table className="w-full min-w-[760px] text-left text-sm">
                            <thead className="text-xs uppercase tracking-[0.16em] text-[#6f6f6f]">
                                <tr className="border-b border-white/10">
                                    <th className="pb-3 font-medium">Member</th>
                                    <th className="pb-3 font-medium">Workspace</th>
                                    <th className="pb-3 font-medium">Role</th>
                                    <th className="pb-3 font-medium">Usage</th>
                                    <th className="pb-3 font-medium">Cost</th>
                                    <th className="pb-3 font-medium">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/10">
                                {organizationMembers.map((member) => {
                                    const usage = usageByMember.get(member.id) || usageByMember.get(member.profile_id) || { tokens: 0, costCents: 0, events: 0 };
                                    const organization = organizationById.get(member.organization_id);
                                    const isCurrentUser = member.profile_id === user?.id;

                                    return (
                                        <tr key={member.id}>
                                            <td className="py-4 pr-4 text-[#d7d7d7]">
                                                <p>{isCurrentUser ? user?.name : `Member ${member.profile_id.slice(0, 8)}`}</p>
                                                <p className="mt-1 text-xs text-[#8a8a8a]">{isCurrentUser ? user?.email : member.profile_id}</p>
                                            </td>
                                            <td className="py-4 pr-4 text-[#8a8a8a]">{organization?.name || "Unknown workspace"}</td>
                                            <td className="py-4 pr-4 text-[#8a8a8a]">{member.role}</td>
                                            <td className="py-4 pr-4 text-[#8a8a8a]">{formatCompactNumber(usage.tokens)} tokens · {formatNumber(usage.events)} events</td>
                                            <td className="py-4 pr-4 text-[#8a8a8a]">{formatMoney(usage.costCents)}</td>
                                            <td className="py-4 text-[#8a8a8a]">{member.is_active ? "Active" : "Inactive"}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <EmptyState text="No members have been added yet. Create a team or organization to add the first owner row." />
                )}
            </section>

            <section className="rounded-xl border border-white/10 bg-[#0b0b0b] p-5">
                <h2 className="text-lg font-medium text-white">Why create a team?</h2>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                    {benefits.map(([title, description]) => (
                        <div key={title} className="rounded-xl border border-white/10 bg-black p-4">
                            <h3 className="text-sm font-medium text-white">{title}</h3>
                            <p className="mt-2 text-sm leading-6 text-[#8a8a8a]">{description}</p>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}

function SpendingTab({ payments, usage }: { payments: Payment[]; usage: UsageRollup[] }) {
    const totalPaid = payments.filter((payment) => payment.status === "captured").reduce((sum, payment) => sum + Number(payment.amount_cents || 0), 0);
    const usageSpend = usage.reduce((sum, item) => sum + Number(item.cost_cents || 0), 0);

    return (
        <div className="mt-6 space-y-6">
            <div className="grid gap-3 sm:grid-cols-2">
                <MetricCard label="Subscription payments" value={formatMoney(totalPaid)} />
                <MetricCard label="Usage cost tracked" value={formatMoney(usageSpend)} />
            </div>
            <PaymentList payments={payments} title="Recent payments" emptyText="No payments have been recorded in Supabase yet." />
        </div>
    );
}

function BillingTab({ account, billingPeriods }: { account: IndividualAccount | null; billingPeriods: BillingPeriod[] }) {
    return (
        <div className="mt-6 space-y-6">
            <InfoPanel
                title="Billing"
                rows={[
                    ["Current period", account?.current_period_start && account?.current_period_end ? `${formatLongDate(account.current_period_start)} to ${formatLongDate(account.current_period_end)}` : "Not active"],
                    ["Next billing date", formatLongDate(account?.next_billing_at)],
                    ["Monthly action limit", account?.monthly_action_limit ? formatNumber(account.monthly_action_limit) : "Not set"],
                    ["Subscription", account?.subscription_status || "Not active"],
                ]}
            />
            <section className="rounded-xl border border-white/10 bg-[#0b0b0b] p-5">
                <h2 className="text-lg font-medium text-white">Billing periods</h2>
                {billingPeriods.length > 0 ? (
                    <div className="mt-4 divide-y divide-white/10">
                        {billingPeriods.map((period) => (
                            <div key={period.id} className="grid gap-2 py-4 text-sm sm:grid-cols-[1fr_auto_auto] sm:items-center">
                                <span className="text-[#d7d7d7]">{formatLongDate(period.period_start)} to {formatLongDate(period.period_end)}</span>
                                <span className="text-[#8a8a8a]">{formatMoney(period.amount_paid_cents)}</span>
                                <span className="text-[#8a8a8a]">{period.status}</span>
                            </div>
                        ))}
                    </div>
                ) : <EmptyState text="No billing periods have been created yet." />}
            </section>
        </div>
    );
}

function InvoicesTab({ payments }: { payments: Payment[] }) {
    return <PaymentList payments={payments} title="Invoices" emptyText="No invoices or payment records have been saved yet." />;
}

function PaymentList({ payments, title, emptyText }: { payments: Payment[]; title: string; emptyText: string }) {
    return (
        <section className="mt-6 rounded-xl border border-white/10 bg-[#0b0b0b] p-5">
            <h2 className="text-lg font-medium text-white">{title}</h2>
            {payments.length > 0 ? (
                <div className="mt-4 divide-y divide-white/10">
                    {payments.map((payment) => (
                        <div key={payment.id} className="grid gap-2 py-4 text-sm sm:grid-cols-[1fr_auto_auto] sm:items-center">
                            <span className="text-[#d7d7d7]">{payment.provider} payment</span>
                            <span className="text-[#8a8a8a]">{formatMoney(payment.amount_cents, payment.currency)}</span>
                            <span className="text-[#8a8a8a]">{payment.status} · {formatLongDate(payment.paid_at || payment.created_at)}</span>
                        </div>
                    ))}
                </div>
            ) : <EmptyState text={emptyText} />}
        </section>
    );
}

function InfoPanel({ title, rows }: { title: string; rows: [string, string][] }) {
    return (
        <section className="mt-6 rounded-xl border border-white/10 bg-[#0b0b0b] p-5">
            <h2 className="text-lg font-medium text-white">{title}</h2>
            <div className="mt-4 divide-y divide-white/10">
                {rows.map(([label, value]) => (
                    <div key={label} className="grid gap-1 py-3 text-sm sm:grid-cols-[220px_1fr]">
                        <span className="text-[#8a8a8a]">{label}</span>
                        <span className="text-[#d7d7d7]">{value}</span>
                    </div>
                ))}
            </div>
        </section>
    );
}

function MetricCard({ label, value }: { label: string; value: string }) {
    return (
        <article className="rounded-xl border border-white/10 bg-[#0b0b0b] p-5">
            <p className="text-sm text-[#8a8a8a]">{label}</p>
            <p className="mt-3 text-3xl font-medium tracking-[-0.04em] text-white">{value}</p>
        </article>
    );
}

function EmptyState({ text }: { text: string }) {
    return <p className="mt-4 rounded-xl border border-white/10 bg-black p-4 text-sm text-[#8a8a8a]">{text}</p>;
}
