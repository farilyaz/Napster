"use client";

import AppleSpinner from "@/components/appleSpinner";
import { demoAuthBypassEnabled } from "@/lib/demo-auth";
import { getAvatarUrlFromUser, getDisplayNameFromUser } from "@/lib/profile";
import { getPublicPlanPricing } from "@/lib/pricing";
import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import Link from "next/link";
import { Work_Sans } from "next/font/google";
import { useRouter } from "next/navigation";
import type { ChangeEvent, FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";

type DashboardUser = {
    id: string;
    email: string;
    name: string;
    avatarUrl?: string;
};

const workSans = Work_Sans({
    subsets: ["latin"],
    weight: ["800", "900"],
    style: ["italic"],
});

type DashboardTab = "overview" | "settings" | "members" | "usage" | "spending" | "billing" | "invoices";

type IndividualAccount = {
    display_name: string | null;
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

type Profile = {
    full_name: string | null;
    avatar_url: string | null;
};

type Plan = {
    id: string;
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
    metadata: { workspaceType?: string; logoUrl?: string } | null;
    created_at: string;
};

type OrganizationMember = {
    id: string;
    profileId: string;
    name: string;
    email: string;
    avatarUrl: string | null;
    role: string;
    isActive: boolean;
    joinedAt: string | null;
    usedTokens: number;
    remainingTokens: number;
};

type SearchUser = {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
    alreadyMember: boolean;
};

type PendingInvitation = {
    id: string;
    email: string;
    role: string;
    status: string;
    expires_at: string;
    created_at: string;
    organization: Organization | null;
};

type SubscriptionSummary = {
    plan_id: string;
    status: string;
    amount_cents: number;
    currency: string;
    current_period_start: string | null;
    current_period_end: string | null;
    next_billing_at: string | null;
};

type DashboardData = {
    account: IndividualAccount | null;
    subscription: SubscriptionSummary | null;
    plans: Plan[];
    usage: UsageRollup[];
    payments: Payment[];
    billingPeriods: BillingPeriod[];
    organizations: Organization[];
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
    { id: "billing", label: "Billing & invoices" },
    { id: "invoices", label: "Invoices" },
];

const dashboardNavGroups: Array<Array<{ label: string; icon: IconName; tab?: DashboardTab; href?: string }>> = [
    [
        { label: "Overview", icon: "activity", tab: "overview" },
        { label: "Members", icon: "team", tab: "members" },
        { label: "Settings", icon: "settings", tab: "settings" },
    ],
    [
        { label: "Usage", icon: "tokens", tab: "usage" },
        { label: "Billing & invoices", icon: "billing", tab: "billing" },
    ],
    [
        { label: "Docs", icon: "docs", href: "/docs" },
        { label: "Contact sales", icon: "contact", href: "/enterprise" },
    ],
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

const usdRates: Record<string, number> = {
    USD: 1,
    INR: 1 / 83,
};

function toUsdCents(cents?: number | null, currency = "USD") {
    const rate = usdRates[currency.toUpperCase()] ?? 1;
    return Math.round(Number(cents || 0) * rate);
}

function formatPaymentAmount(cents?: number | null, currency = "USD") {
    const original = formatMoney(cents, currency);
    if (currency.toUpperCase() === "USD") return original;
    return `${original} · ${formatMoney(toUsdCents(cents, currency), "USD")} USD`;
}

function formatPlanPrice(plan: Plan) {
    const publicPricing = getPublicPlanPricing(plan.slug);

    if (publicPricing?.monthlyPriceCents === null) {
        return publicPricing.monthlyLabel;
    }

    if (publicPricing?.monthlyPriceCents !== undefined) {
        return formatMoney(publicPricing.monthlyPriceCents, publicPricing.currency);
    }

    return formatMoney(plan.price_cents, plan.currency);
}

function formatStatus(status?: string | null) {
    if (!status) return "Not active";
    return status
        .split("_")
        .map((part) => part.slice(0, 1).toUpperCase() + part.slice(1))
        .join(" ");
}

function getPlanLabel(planSlug?: string | null) {
    if (!planSlug || planSlug === "hobby") return "Testing";
    return planSlug.slice(0, 1).toUpperCase() + planSlug.slice(1);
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

type IconName = "activity" | "tokens" | "spend" | "calendar" | "plans" | "settings" | "team" | "billing" | "invoice" | "plus" | "help" | "docs" | "contact" | "logout";

function UiIcon({ name, className = "h-4 w-4" }: { name: IconName; className?: string }) {
    const iconClass = `${className} shrink-0`;

    if (name === "activity") {
        return (
            <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M4 13h4l2-6 4 12 2-6h4" />
            </svg>
        );
    }

    if (name === "tokens") {
        return (
            <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M7 8.5 12 5l5 3.5v7L12 19l-5-3.5Z" />
                <path d="m7 8.5 5 3.5 5-3.5" />
                <path d="M12 12v7" />
            </svg>
        );
    }

    if (name === "spend") {
        return (
            <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M12 3v18" />
                <path d="M17 7.5c-.8-1-2.4-1.7-4.3-1.7-2.4 0-4.2 1-4.2 2.7 0 4.2 8.7 1.8 8.7 6.1 0 1.8-1.8 3-4.5 3-2.2 0-4-.8-4.9-2.1" />
            </svg>
        );
    }

    if (name === "calendar") {
        return (
            <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <rect x="4" y="5" width="16" height="15" rx="2" />
                <path d="M8 3v4" />
                <path d="M16 3v4" />
                <path d="M4 10h16" />
            </svg>
        );
    }

    if (name === "plans") {
        return (
            <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M5 7.5h14" />
                <path d="M7 12h10" />
                <path d="M9 16.5h6" />
                <rect x="4" y="4" width="16" height="16" rx="2" />
            </svg>
        );
    }

    if (name === "settings") {
        return <TabIcon id="settings" />;
    }

    if (name === "team") {
        return <TabIcon id="members" />;
    }

    if (name === "billing") {
        return <TabIcon id="billing" />;
    }

    if (name === "invoice") {
        return <TabIcon id="invoices" />;
    }

    if (name === "help") {
        return (
            <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M9.5 9a2.8 2.8 0 0 1 5.4 1c0 2-2.9 2.2-2.9 4.3" />
                <path d="M12 17.5h.01" />
                <circle cx="12" cy="12" r="8.5" />
            </svg>
        );
    }

    if (name === "docs") {
        return (
            <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M7 4h7l4 4v12H7Z" />
                <path d="M14 4v4h4" />
                <path d="M9.5 13h5" />
                <path d="M9.5 16h5" />
            </svg>
        );
    }

    if (name === "contact") {
        return (
            <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M5 7.5h14v10H5Z" />
                <path d="m5 8 7 5 7-5" />
            </svg>
        );
    }

    if (name === "logout") {
        return (
            <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M10 5H6.5A1.5 1.5 0 0 0 5 6.5v11A1.5 1.5 0 0 0 6.5 19H10" />
                <path d="M14 8l4 4-4 4" />
                <path d="M18 12H9" />
            </svg>
        );
    }

    return (
        <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M12 5v14" />
            <path d="M5 12h14" />
        </svg>
    );
}

function SectionTitle({ icon, title }: { icon: IconName; title: string }) {
    return (
        <div className="flex items-center gap-2 text-white">
            <UiIcon name={icon} />
            <h2 className="text-lg font-medium">{title}</h2>
        </div>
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

const demoUser: DashboardUser = {
    id: "demo-profile",
    email: "demo@nap-code.com",
    name: "Nap Demo",
};

function createDemoDashboardData(): DashboardData {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const periodStart = new Date(today);
    periodStart.setDate(today.getDate() - 12);
    const periodEnd = new Date(today);
    periodEnd.setDate(today.getDate() + 18);
    const nextBilling = new Date(periodEnd);
    nextBilling.setDate(periodEnd.getDate() + 1);

    const usage: UsageRollup[] = Array.from({ length: 42 }, (_, index) => {
        const date = new Date(today);
        date.setDate(today.getDate() - (41 - index));
        const actions = index % 6 === 0 ? 0 : 8 + ((index * 7) % 34);
        const billableTokens = actions * (900 + (index % 5) * 140);

        return {
            usage_date: formatDateKey(date),
            input_tokens: Math.round(billableTokens * 0.58),
            output_tokens: Math.round(billableTokens * 0.32),
            cached_tokens: Math.round(billableTokens * 0.1),
            billable_tokens: billableTokens,
            cost_cents: Math.round(billableTokens / 1200),
            action_count: actions,
            security_review_count: actions > 0 ? Math.max(1, Math.round(actions / 9)) : 0,
        };
    });

    const usedTokens = usage.reduce((sum, item) => sum + item.billable_tokens, 0);
    const includedTokens = 1_500_000;

    return {
        account: {
            display_name: demoUser.name,
            plan_slug: "pro",
            subscription_status: "active",
            included_tokens: includedTokens,
            purchased_tokens: 0,
            used_tokens: usedTokens,
            remaining_tokens: Math.max(includedTokens - usedTokens, 0),
            monthly_action_limit: 10_000,
            current_period_start: periodStart.toISOString(),
            current_period_end: periodEnd.toISOString(),
            next_billing_at: nextBilling.toISOString(),
        },
        subscription: {
            plan_id: "plan-pro-monthly",
            status: "active",
            amount_cents: 20_000,
            currency: "USD",
            current_period_start: periodStart.toISOString(),
            current_period_end: periodEnd.toISOString(),
            next_billing_at: nextBilling.toISOString(),
        },
        plans: [
            {
                id: "plan-pro-monthly",
                slug: "pro",
                name: "Pro",
                price_cents: 20_000,
                currency: "USD",
                interval: "month",
                included_tokens: includedTokens,
                monthly_action_limit: 10_000,
            },
            {
                id: "plan-max-monthly",
                slug: "max",
                name: "Max",
                price_cents: 50_000,
                currency: "USD",
                interval: "month",
                included_tokens: 4_000_000,
                monthly_action_limit: 30_000,
            },
            {
                id: "plan-enterprise",
                slug: "enterprise",
                name: "Enterprise",
                price_cents: 0,
                currency: "USD",
                interval: "custom",
                included_tokens: 0,
                monthly_action_limit: null,
            },
        ],
        usage,
        payments: [
            {
                id: "demo-payment-pro",
                amount_cents: 20_000,
                currency: "USD",
                status: "captured",
                provider: "demo",
                paid_at: periodStart.toISOString(),
                created_at: periodStart.toISOString(),
            },
        ],
        billingPeriods: [
            {
                id: "demo-billing-period",
                period_start: periodStart.toISOString(),
                period_end: periodEnd.toISOString(),
                amount_due_cents: 0,
                amount_paid_cents: 20_000,
                tokens_included: includedTokens,
                tokens_used: usedTokens,
                action_count: usage.reduce((sum, item) => sum + item.action_count, 0),
                status: "active",
            },
        ],
        organizations: [
            {
                id: "demo-organization",
                name: "Nap Demo Org",
                slug: "nap-demo-org",
                seat_count: 3,
                plan_slug: "pro",
                subscription_status: "active",
                metadata: { workspaceType: "demo", logoUrl: "/enter.svg" },
                created_at: periodStart.toISOString(),
            },
        ],
    };
}

export default function DashboardPage() {
    const router = useRouter();
    const [user, setUser] = useState<DashboardUser | null>(null);
    const [dashboardData, setDashboardData] = useState<DashboardData>({
        account: null,
        subscription: null,
        plans: [],
        usage: [],
        payments: [],
        billingPeriods: [],
        organizations: [],
    });
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");
    const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
    const [accountMenuOpen, setAccountMenuOpen] = useState(false);
    const [helpOpen, setHelpOpen] = useState(false);
    const [inviteLinkHandled, setInviteLinkHandled] = useState(false);
    const configured = isSupabaseConfigured();

    const supabase = useMemo(() => {
        if (!configured) return null;
        return createSupabaseBrowserClient();
    }, [configured]);

    useEffect(() => {
        const loadDashboard = async () => {
            if (demoAuthBypassEnabled) {
                setUser(demoUser);
                setDashboardData(createDemoDashboardData());
                setLoading(false);
                return;
            }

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

            let profileId = sessionUser.id;
            const accessToken = data.session?.access_token;
            if (accessToken) {
                const syncResponse = await fetch("/api/auth/sync-profile", {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${accessToken}`,
                    },
                });

                if (syncResponse.ok) {
                    const syncResult = await syncResponse.json();
                    profileId = syncResult.canonicalProfileId || sessionUser.id;
                }
            }

            const today = new Date();
            const usageStart = new Date(today);
            usageStart.setDate(today.getDate() - 180);

            const [profileResult, accountResult, subscriptionResult, plansResult, usageResult, paymentsResult, billingResult, organizationsResult] = await Promise.all([
                supabase
                    .from("profiles")
                    .select("full_name, avatar_url")
                    .eq("id", profileId)
                    .maybeSingle(),
                supabase
                    .from("individual_accounts")
                    .select("display_name, plan_slug, subscription_status, included_tokens, purchased_tokens, used_tokens, remaining_tokens, monthly_action_limit, current_period_start, current_period_end, next_billing_at")
                    .eq("profile_id", profileId)
                    .maybeSingle(),
                supabase
                    .from("subscriptions")
                    .select("plan_id, status, amount_cents, currency, current_period_start, current_period_end, next_billing_at")
                    .eq("profile_id", profileId)
                    .in("status", ["active", "trialing", "past_due"])
                    .order("created_at", { ascending: false })
                    .limit(1)
                    .maybeSingle(),
                supabase
                    .from("plans")
                    .select("id, slug, name, price_cents, currency, interval, included_tokens, monthly_action_limit")
                    .eq("account_kind", "individual")
                    .order("price_cents", { ascending: true }),
                supabase
                    .from("usage_rollups_daily")
                    .select("usage_date, input_tokens, output_tokens, cached_tokens, billable_tokens, cost_cents, action_count, security_review_count")
                    .eq("profile_id", profileId)
                    .gte("usage_date", formatDateKey(usageStart))
                    .order("usage_date", { ascending: true }),
                supabase
                    .from("payments")
                    .select("id, amount_cents, currency, status, provider, paid_at, created_at")
                    .eq("profile_id", profileId)
                    .order("created_at", { ascending: false })
                    .limit(12),
                supabase
                    .from("billing_periods")
                    .select("id, period_start, period_end, amount_due_cents, amount_paid_cents, tokens_included, tokens_used, action_count, status")
                    .eq("profile_id", profileId)
                    .order("period_start", { ascending: false })
                    .limit(12),
                supabase
                    .from("organizations")
                    .select("id, name, slug, seat_count, plan_slug, subscription_status, metadata, created_at")
                    .order("created_at", { ascending: false }),
            ]);

            const errors = [
                profileResult.error,
                accountResult.error,
                subscriptionResult.error,
                plansResult.error,
                usageResult.error,
                paymentsResult.error,
                billingResult.error,
                organizationsResult.error,
            ].filter(Boolean);
            if (errors.length > 0) {
                setErrorMessage(errors[0]?.message || "Could not load dashboard data.");
            }

            const profile = profileResult.data as Profile | null;
            const account = accountResult.data as IndividualAccount | null;
            const displayName = account?.display_name || profile?.full_name || getDisplayNameFromUser(sessionUser);
            const avatarUrl = profile?.avatar_url || getAvatarUrlFromUser(sessionUser) || undefined;

            setUser({
                id: profileId,
                email: sessionUser.email ?? "user@nap-code.com",
                name: displayName,
                avatarUrl,
            });

            setDashboardData({
                account,
                subscription: subscriptionResult.data as SubscriptionSummary | null,
                plans: (plansResult.data || []) as Plan[],
                usage: (usageResult.data || []) as UsageRollup[],
                payments: (paymentsResult.data || []) as Payment[],
                billingPeriods: (billingResult.data || []) as BillingPeriod[],
                organizations: (organizationsResult.data || []) as Organization[],
            });
            setLoading(false);
        };

        loadDashboard();
    }, [router, supabase]);

    useEffect(() => {
        if (demoAuthBypassEnabled) return;
        if (!supabase || inviteLinkHandled) return;

        const invitationId = new URLSearchParams(window.location.search).get("acceptInvite");
        if (!invitationId) return;

        const acceptInviteFromLink = async () => {
            setInviteLinkHandled(true);
            const { data } = await supabase.auth.getSession();
            const accessToken = data.session?.access_token;

            if (!accessToken) {
                router.replace(`/login?next=${encodeURIComponent(`/dashboard?acceptInvite=${invitationId}`)}`);
                return;
            }

            const response = await fetch("/api/organizations/accept-invite", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${accessToken}`,
                },
                body: JSON.stringify({ invitationId }),
            });
            const result = await response.json();

            if (!response.ok || !result.organizationId) {
                setActiveTab("members");
                setErrorMessage(result.error || "Could not accept organisation invitation.");
                return;
            }

            router.replace(`/dashboard/organizations/${result.organizationId}`);
        };

        acceptInviteFromLink();
    }, [inviteLinkHandled, router, supabase]);

    useEffect(() => {
        const tab = new URLSearchParams(window.location.search).get("tab") as DashboardTab | null;
        if (tab && tabs.some((item) => item.id === tab)) {
            queueMicrotask(() => setActiveTab(tab));
        }
    }, []);

    const signOut = async () => {
        if (demoAuthBypassEnabled) {
            router.replace("/");
            return;
        }

        if (!supabase) return;
        await supabase.auth.signOut();
        router.replace("/login");
    };

    const getAccessToken = async () => {
        if (!supabase) return null;
        const { data } = await supabase.auth.getSession();
        return data.session?.access_token || null;
    };

    const createOrganisation = async (name: string) => {
        if (demoAuthBypassEnabled) {
            const cleanName = name.trim();
            if (cleanName.length < 2) {
                return { ok: false, error: "Organisation name must be at least 2 characters." };
            }

            const organization: Organization = {
                id: `demo-org-${Date.now()}`,
                name: cleanName,
                slug: cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
                seat_count: 1,
                plan_slug: "pro",
                subscription_status: "active",
                metadata: { workspaceType: "demo", logoUrl: "/enter.svg" },
                created_at: new Date().toISOString(),
            };

            setDashboardData((current) => ({
                ...current,
                organizations: [organization, ...current.organizations],
            }));

            return { ok: true, organization };
        }

        if (!supabase || !user) {
            return { ok: false, error: "You need to be logged in before creating an organisation." };
        }

        const cleanName = name.trim();
        if (cleanName.length < 2) {
            return { ok: false, error: "Organisation name must be at least 2 characters." };
        }

        const accessToken = await getAccessToken();
        if (!accessToken) {
            return { ok: false, error: "Your login expired. Please log in again." };
        }

        const response = await fetch("/api/organizations/create", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({ name: cleanName }),
        });

        const result = await response.json();
        if (!response.ok) {
            return { ok: false, error: result.error || "Could not create organisation." };
        }

        setDashboardData((current) => ({
            ...current,
            organizations: [result.organization as Organization, ...current.organizations],
        }));

        return { ok: true, organization: result.organization as Organization };
    };

    const loadOrganisationMembers = async (organizationId: string) => {
        if (demoAuthBypassEnabled) {
            return {
                ok: true,
                members: [
                    {
                        id: `${organizationId}-owner`,
                        profileId: demoUser.id,
                        name: demoUser.name,
                        email: demoUser.email,
                        avatarUrl: null,
                        role: "owner",
                        isActive: true,
                        joinedAt: new Date().toISOString(),
                        usedTokens: 286_000,
                        remainingTokens: 1_214_000,
                    },
                ] as OrganizationMember[],
            };
        }

        const accessToken = await getAccessToken();
        if (!accessToken) {
            return { ok: false, error: "Your login expired. Please log in again.", members: [] as OrganizationMember[] };
        }

        const response = await fetch(`/api/organizations/members?organizationId=${encodeURIComponent(organizationId)}`, {
            headers: { Authorization: `Bearer ${accessToken}` },
        });
        const result = await response.json();

        if (!response.ok) {
            return { ok: false, error: result.error || "Could not load organisation members.", members: [] as OrganizationMember[] };
        }

        return { ok: true, members: (result.members || []) as OrganizationMember[] };
    };

    const searchOrganisationUsers = async (organizationId: string, query: string) => {
        if (demoAuthBypassEnabled) {
            const users: SearchUser[] = query.trim()
                ? [
                    {
                        id: "demo-user-security",
                        name: "Security Teammate",
                        email: "security@nap-code.com",
                        avatarUrl: null,
                        alreadyMember: false,
                    },
                ]
                : [];
            return { ok: true, users };
        }

        const accessToken = await getAccessToken();
        if (!accessToken) {
            return { ok: false, error: "Your login expired. Please log in again.", users: [] as SearchUser[] };
        }

        const response = await fetch(`/api/organizations/search-users?organizationId=${encodeURIComponent(organizationId)}&q=${encodeURIComponent(query)}`, {
            headers: { Authorization: `Bearer ${accessToken}` },
        });
        const result = await response.json();

        if (!response.ok) {
            return { ok: false, error: result.error || "Could not search users.", users: [] as SearchUser[] };
        }

        return { ok: true, users: (result.users || []) as SearchUser[] };
    };

    const addOrganisationMember = async (organizationId: string, profileId: string, role: string) => {
        if (demoAuthBypassEnabled) {
            setDashboardData((current) => ({
                ...current,
                organizations: current.organizations.map((organization) => (
                    organization.id === organizationId
                        ? { ...organization, seat_count: organization.seat_count + 1 }
                        : organization
                )),
            }));
            return { ok: true, seatCount: undefined };
        }

        const accessToken = await getAccessToken();
        if (!accessToken) {
            return { ok: false, error: "Your login expired. Please log in again." };
        }

        const response = await fetch("/api/organizations/add-member", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({ organizationId, profileId, role }),
        });
        const result = await response.json();

        if (!response.ok) {
            return { ok: false, error: result.error || "Could not add organisation member." };
        }

        setDashboardData((current) => ({
            ...current,
            organizations: current.organizations.map((organization) => (
                organization.id === organizationId
                    ? { ...organization, seat_count: result.seatCount ?? organization.seat_count }
                    : organization
            )),
        }));

        return { ok: true, seatCount: result.seatCount as number | undefined };
    };

    const loadMyInvitations = async () => {
        if (demoAuthBypassEnabled) {
            return { ok: true, invitations: [] as PendingInvitation[] };
        }

        const accessToken = await getAccessToken();
        if (!accessToken) {
            return { ok: false, error: "Your login expired. Please log in again.", invitations: [] as PendingInvitation[] };
        }

        const response = await fetch("/api/organizations/my-invitations", {
            headers: { Authorization: `Bearer ${accessToken}` },
        });
        const result = await response.json();

        if (!response.ok) {
            return { ok: false, error: result.error || "Could not load invitations.", invitations: [] as PendingInvitation[] };
        }

        return {
            ok: true,
            error: result.setupMissing ? "Organisation invitations are not ready until the Supabase schema is applied." : undefined,
            invitations: (result.invitations || []) as PendingInvitation[],
        };
    };

    const acceptInvitation = async (invitationId: string) => {
        if (demoAuthBypassEnabled) {
            return { ok: true, organizationId: invitationId };
        }

        const accessToken = await getAccessToken();
        if (!accessToken) {
            return { ok: false, error: "Your login expired. Please log in again." };
        }

        const response = await fetch("/api/organizations/accept-invite", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({ invitationId }),
        });
        const result = await response.json();

        if (!response.ok) {
            return { ok: false, error: result.error || "Could not accept invitation." };
        }

        return { ok: true, organizationId: result.organizationId as string };
    };

    const updateAccountName = async (name: string) => {
        if (demoAuthBypassEnabled) {
            const cleanName = name.trim();
            if (cleanName.length < 2) {
                return { ok: false, error: "Account name must be at least 2 characters." };
            }

            setDashboardData((current) => ({
                ...current,
                account: current.account ? { ...current.account, display_name: cleanName } : current.account,
            }));
            setUser((current) => current ? { ...current, name: cleanName } : current);
            return { ok: true };
        }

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
                display_name: cleanName,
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

        const { error: accountError } = await supabase
            .from("individual_accounts")
            .update({ display_name: cleanName })
            .eq("profile_id", user.id);

        if (accountError) {
            return { ok: false, error: accountError.message };
        }

        setDashboardData((current) => ({
            ...current,
            account: current.account ? { ...current.account, display_name: cleanName } : current.account,
        }));
        setUser((current) => current ? { ...current, name: cleanName } : current);
        return { ok: true };
    };

    const updateProfilePicture = async (file: File) => {
        if (demoAuthBypassEnabled) {
            if (!file.type.startsWith("image/")) {
                return { ok: false, error: "Please choose an image file." };
            }

            const avatarUrl = URL.createObjectURL(file);
            setUser((current) => current ? { ...current, avatarUrl } : current);
            return { ok: true, avatarUrl };
        }

        if (!supabase || !user) {
            return { ok: false, error: "You need to be logged in before changing your profile picture." };
        }

        if (!file.type.startsWith("image/")) {
            return { ok: false, error: "Please choose an image file." };
        }

        if (file.size > 5 * 1024 * 1024) {
            return { ok: false, error: "Profile picture must be smaller than 5 MB." };
        }

        const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "png";
        const filePath = `${user.id}/avatar-${Date.now()}.${extension}`;
        const { error: uploadError } = await supabase.storage
            .from("profile-avatars")
            .upload(filePath, file, {
                cacheControl: "3600",
                upsert: true,
                contentType: file.type,
            });

        if (uploadError) {
            return { ok: false, error: uploadError.message };
        }

        const { data: publicUrlData } = supabase.storage
            .from("profile-avatars")
            .getPublicUrl(filePath);
        const avatarUrl = `${publicUrlData.publicUrl}?v=${Date.now()}`;

        const { error: authError } = await supabase.auth.updateUser({
            data: {
                avatar_url: avatarUrl,
                picture: avatarUrl,
            },
        });

        if (authError) {
            return { ok: false, error: authError.message };
        }

        const { error: profileError } = await supabase
            .from("profiles")
            .update({ avatar_url: avatarUrl })
            .eq("id", user.id);

        if (profileError) {
            return { ok: false, error: profileError.message };
        }

        setUser((current) => current ? { ...current, avatarUrl } : current);
        return { ok: true, avatarUrl };
    };

    const subscriptionPlan = dashboardData.plans.find((plan) => plan.id === dashboardData.subscription?.plan_id);
    const currentPlan = subscriptionPlan?.slug || dashboardData.account?.plan_slug || "hobby";
    const subscriptionTier = getPlanLabel(currentPlan);

    if (loading) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-black text-white">
                <AppleSpinner label="Loading dashboard" />
            </main>
        );
    }

    if (!configured && !demoAuthBypassEnabled) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-black px-6 text-white">
                <div className="max-w-md rounded-xl bg-[#0b0b0b] p-8">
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
            <header className="fixed inset-x-0 top-0 z-50 flex min-h-12 w-full items-center justify-between bg-black px-4 py-3 sm:px-6 lg:h-12 lg:px-20 lg:py-0">
                <Link href="/" aria-label="Nap Code home">
                    <h2 className={`${workSans.className} text-lg font-black italic tracking-[-0.1em] text-white`}>NAP</h2>
                </Link>
                <button
                    type="button"
                    onClick={signOut}
                    className="rounded-full bg-[#161616] px-5 py-1.5 text-sm text-white transition hover:bg-[#2b2b2b] text-nowrap"
                >
                    Logout
                </button>
            </header>

            <div className="min-h-screen px-4 pt-20 sm:px-6 lg:px-20">
                <div className="lg:grid lg:min-h-[calc(100vh-5rem)] lg:grid-cols-[232px_minmax(0,1fr)] lg:gap-20">
                <aside className="flex flex-col border-b border-white/10 bg-black py-3 lg:sticky lg:top-20 lg:h-[calc(100vh-5rem)] lg:border-b-0 lg:border-r lg:border-white/10">
                    <div className="relative">
                        <div className="flex items-center gap-2.5 rounded-xl bg-[#0b0b0b] px-3 py-2">
                            {user?.avatarUrl ? (
                                <img src={user.avatarUrl} alt="Profile" className="h-8 w-8 rounded-full object-cover" />
                            ) : (
                                <span className="grid h-8 w-8 place-items-center rounded-full bg-white text-xs font-medium uppercase text-black">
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
                                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[#8a8a8a] transition-colors hover:text-white focus-visible:outline focus-visible:outline-1 focus-visible:outline-white/30"
                                aria-label="Open account menu"
                                aria-expanded={accountMenuOpen}
                            >
                                <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                                    <circle cx="5" cy="10" r="1.35" />
                                    <circle cx="10" cy="10" r="1.35" />
                                    <circle cx="15" cy="10" r="1.35" />
                                </svg>
                            </button>
                        </div>

                        {accountMenuOpen ? (
                            <div className="absolute left-0 right-0 top-[calc(100%+10px)] z-20 rounded-xl bg-[#101010] p-2 shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
                                <div className="px-3 py-2">
                                    <p className="text-sm font-medium text-white">{user?.name}</p>
                                    <p className="mt-0.5 truncate text-xs text-[#8a8a8a]">{user?.email}</p>
                                </div>
                                <Link href="/pricing" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-[#d7d7d7] hover:bg-white/[0.06]">
                                    <UiIcon name="plans" />
                                    View plans
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => setHelpOpen((value) => !value)}
                                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm text-[#d7d7d7] hover:bg-white/[0.06]"
                                >
                                    <UiIcon name="help" />
                                    Help
                                </button>
                                {helpOpen ? (
                                    <div className="ml-3 border-l border-white/10 pl-2">
                                        <Link href="/docs" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-[#8a8a8a] hover:bg-white/[0.06] hover:text-white">
                                            <UiIcon name="docs" />
                                            Docs
                                        </Link>
                                        <Link href="/enterprise" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-[#8a8a8a] hover:bg-white/[0.06] hover:text-white">
                                            <UiIcon name="contact" />
                                            Contact us
                                        </Link>
                                    </div>
                                ) : null}
                                <button
                                    type="button"
                                    onClick={signOut}
                                    className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm text-[#ff7777] hover:bg-white/[0.06]"
                                >
                                    <UiIcon name="logout" />
                                    Logout
                                </button>
                            </div>
                        ) : null}
                    </div>

                    <nav className="mt-12 text-sm">
                        {dashboardNavGroups.map((group, groupIndex) => (
                            <div key={groupIndex} className={groupIndex === 0 ? "space-y-0.5" : "mt-2.5 space-y-0.5 border-t border-[#515151] pt-2.5"}>
                                {group.map((item) => {
                                    const active = item.tab ? activeTab === item.tab : false;
                                    const className = `flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-left transition ${
                                        active
                                            ? "bg-[#1E1E1E] text-white"
                                            : "text-[#9a9a9a] hover:bg-white/[0.06] hover:text-white"
                                    }`;

                                    if (item.href) {
                                        return (
                                            <Link key={item.label} href={item.href} className={className}>
                                                <UiIcon name={item.icon} />
                                                {item.label}
                                            </Link>
                                        );
                                    }

                                    return (
                                        <button
                                            key={item.label}
                                            type="button"
                                            onClick={() => item.tab && setActiveTab(item.tab)}
                                            className={className}
                                        >
                                            <UiIcon name={item.icon} />
                                            {item.label}
                                        </button>
                                    );
                                })}
                            </div>
                        ))}
                    </nav>

                    <Link href="/" className="mt-5 flex w-max items-center gap-2 rounded-lg px-2.5 py-1 text-sm text-[#d7d7d7] transition hover:bg-white/[0.06] hover:text-white lg:mt-auto">
                        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                            <path d="M12.5 5 7.5 10l5 5" />
                            <path d="M8 10h8" />
                        </svg>
                        <span>Go back</span>
                    </Link>
                </aside>

                <section className="py-6">
                    <header className={activeTab === "overview" && !errorMessage ? "hidden" : "pb-2"}>
                        {activeTab !== "overview" ? (
                            <h1 className="text-xl font-medium tracking-[-0.04em] text-white">
                                {tabs.find((tab) => tab.id === activeTab)?.label}
                            </h1>
                        ) : null}
                        {errorMessage ? (
                            <p className="mt-4 rounded-xl bg-[#0b0b0b] p-4 text-sm text-[#d7d7d7]">
                                {errorMessage}
                            </p>
                        ) : null}
                    </header>

                    {activeTab === "overview" ? <OverviewTab data={dashboardData} currentPlan={currentPlan} /> : null}
                    {activeTab === "settings" ? (
                        <SettingsTab
                            key={user?.id || "settings"}
                            user={user}
                            account={dashboardData.account}
                            subscription={dashboardData.subscription}
                            plans={dashboardData.plans}
                            payments={dashboardData.payments}
                            currentPlan={currentPlan}
                            onUpdateName={updateAccountName}
                            onUpdateProfilePicture={updateProfilePicture}
                        />
                    ) : null}
                    {activeTab === "members" ? (
                        <OrganisationTab
                            organizations={dashboardData.organizations}
                            onCreateOrganisation={createOrganisation}
                            onLoadInvitations={loadMyInvitations}
                            onAcceptInvitation={acceptInvitation}
                        />
                    ) : null}
                    {activeTab === "usage" ? <UsageTab usage={dashboardData.usage} account={dashboardData.account} /> : null}
                    {activeTab === "spending" ? <SpendingTab account={dashboardData.account} payments={dashboardData.payments} usage={dashboardData.usage} /> : null}
                    {activeTab === "billing" ? (
                        <div className="space-y-6">
                            <BillingTab account={dashboardData.account} billingPeriods={dashboardData.billingPeriods} />
                            <InvoicesTab payments={dashboardData.payments} />
                        </div>
                    ) : null}
                    {activeTab === "invoices" ? <InvoicesTab payments={dashboardData.payments} /> : null}
                </section>
                </div>
            </div>
        </main>
    );
}

function OverviewTab({ data, currentPlan }: { data: DashboardData; currentPlan: string }) {
    const currentPlanData = data.plans.find((plan) => plan.slug === currentPlan);
    const paidUsdCents = data.payments
        .filter((payment) => payment.status === "captured")
        .reduce((sum, payment) => sum + toUsdCents(payment.amount_cents, payment.currency), 0);

    return (
        <div className="mt-6 space-y-6">
            <section className="rounded-xl bg-[#151515] p-6">
                <div className="grid gap-8 lg:grid-cols-3">
                    <div>
                        <p className="text-4xl font-medium tracking-[-0.05em] text-white sm:text-5xl">28.2M</p>
                        <p className="mt-4 text-sm font-medium text-[#525252]">Tokens used</p>
                        <p className="mt-2 text-sm leading-6 text-[#C8C8C8]">Included Input and Output tokens</p>
                    </div>
                    <div>
                        <p className="text-4xl font-medium tracking-[-0.05em] text-white sm:text-5xl">88</p>
                        <p className="mt-4 text-sm font-medium text-[#525252]">Requests made</p>
                        <p className="mt-2 text-sm leading-6 text-[#CCCCCC]">Including API &amp; tool calls</p>
                    </div>
                    <div>
                        <p className="text-4xl font-medium tracking-[-0.05em] text-white sm:text-5xl">$54.28 / $2500</p>
                        <div className="mt-5 h-2 overflow-hidden rounded-full bg-[#232323]">
                            <div className="h-full w-[2.17%] rounded-full bg-white" />
                        </div>
                        <p className="mt-4 text-sm leading-6 text-[#C8C8C8]">Total spending for the included plan</p>
                    </div>
                </div>
            </section>

            <UsageOverviewGraph usage={data.usage} />

            <div className="grid gap-6 xl:grid-cols-[1fr_390px]">
                <section className="rounded-xl bg-[#0b0b0b] p-5">
                    <SectionTitle icon="activity" title="Daily usage" />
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

                <section className="rounded-xl bg-[#0b0b0b] p-5">
                    <div className="flex items-center justify-between gap-4">
                        <SectionTitle icon="plans" title="Plans" />
                        <Link href="/pricing" className="inline-flex items-center gap-2 text-sm text-[#d7d7d7] hover:text-white">
                            <UiIcon name="plans" className="h-3.5 w-3.5" />
                            View all
                        </Link>
                    </div>
                    <div className="mt-4 space-y-3">
                        {data.plans.length > 0 ? data.plans.map((plan) => (
                            <div
                                key={plan.slug}
                                className={`rounded-xl p-4 transition ${
                                    plan.slug === currentPlan
                                        ? "bg-[#171717] text-white ring-1 ring-white/15 shadow-[0_18px_60px_rgba(0,0,0,0.35)]"
                                        : "bg-black text-white"
                                }`}
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p className="font-medium text-white">
                                            {plan.slug === "hobby" ? "Testing" : plan.name}
                                        </p>
                                        <p className={`mt-1 text-sm ${plan.slug === currentPlan ? "text-[#b8b8b8]" : "text-[#8a8a8a]"}`}>
                                            {plan.monthly_action_limit ? `${formatNumber(plan.monthly_action_limit)} actions` : "Custom usage"}
                                        </p>
                                        <p className={`mt-1 text-xs ${plan.slug === currentPlan ? "text-[#8f8f8f]" : "text-[#6f6f6f]"}`}>
                                            {formatCompactNumber(plan.included_tokens)} included tokens
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm text-white">{formatPlanPrice(plan)}</p>
                                        {plan.slug === currentPlan ? (
                                            <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-xs text-white">
                                                <span className="h-1.5 w-1.5 rounded-full bg-[#43d464]" />
                                                Active
                                            </p>
                                        ) : null}
                                    </div>
                                </div>
                            </div>
                        )) : (
                            <EmptyState text="No plans found in Supabase." />
                        )}
                    </div>
                    {currentPlanData ? (
                        <div className="mt-4 grid gap-2 text-xs text-[#8a8a8a] sm:grid-cols-2">
                            <p>Current allowance: {formatCompactNumber(currentPlanData.included_tokens)} tokens per {currentPlanData.interval}.</p>
                            <p>Paid so far: {formatMoney(paidUsdCents, "USD")} USD equivalent.</p>
                        </div>
                    ) : null}
                </section>
            </div>
        </div>
    );
}

function UsageOverviewGraph({ usage }: { usage: UsageRollup[] }) {
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
    const width = 720;
    const height = 260;
    const paddingX = 28;
    const paddingTop = 34;
    const paddingBottom = 44;
    const innerHeight = height - paddingTop - paddingBottom;
    const days = getRecentDailyUsage(usage, 7).reverse().map((item) => ({
        ...item,
        lines: Math.round(Number(item.tokens || 0) / 120),
        date: item.label,
    }));
    const maxTokens = Math.max(1, ...days.map((item) => item.tokens));
    const maxLines = Math.max(1, ...days.map((item) => item.lines));
    const points = days.map((item, index) => {
        const x = paddingX + (index * (width - paddingX * 2)) / Math.max(days.length - 1, 1);
        const tokenY = paddingTop + (1 - item.tokens / maxTokens) * innerHeight;
        const lineY = paddingTop + (1 - item.lines / maxLines) * innerHeight;

        return { ...item, x, tokenY, lineY };
    });
    const tokenPolyline = points.map((point) => `${point.x},${point.tokenY}`).join(" ");
    const linePolyline = points.map((point) => `${point.x},${point.lineY}`).join(" ");
    const hoveredPoint = hoveredIndex === null ? null : points[hoveredIndex];

    return (
        <section className="relative overflow-hidden rounded-xl bg-[#151515] p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h2 className="text-2xl font-medium tracking-[-0.04em] text-white">Usage</h2>
                    <p className="mt-2 max-w-xl text-sm leading-6 text-[#C8C8C8]">Track of tokens consumed and Lines of code generated</p>
                </div>
                <div className="flex flex-wrap items-center gap-5 text-sm">
                    <span className="inline-flex items-center gap-2 text-[#C7C7C7]">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#C7C7C7]" />
                        tokens used
                    </span>
                    <span className="inline-flex items-center gap-2 text-[#C8C8C8]">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#474747]" />
                        lines of code
                    </span>
                </div>
            </div>

            <div className="relative mt-8">
                {hoveredPoint ? (
                    <div
                        className="pointer-events-none absolute z-20 min-w-44 rounded-lg bg-black px-3 py-2 text-xs text-white shadow-[0_18px_60px_rgba(0,0,0,0.55)]"
                        style={{
                            left: `${(hoveredPoint.x / width) * 100}%`,
                            top: `${Math.min(hoveredPoint.tokenY, hoveredPoint.lineY) - 64}px`,
                            transform: "translateX(-50%)",
                        }}
                    >
                        <p className="font-medium">{hoveredPoint.date}</p>
                        <p className="mt-1 text-[#C7C7C7]">{formatCompactNumber(hoveredPoint.tokens)} tokens used</p>
                        <p className="mt-0.5 text-[#CCCCCC]">{formatNumber(hoveredPoint.lines)} lines of code</p>
                    </div>
                ) : null}

                <svg
                    viewBox={`0 0 ${width} ${height}`}
                    className="h-[260px] w-full overflow-visible"
                    role="img"
                    aria-label="Seven day usage graph for tokens used and lines of code generated"
                    onMouseLeave={() => setHoveredIndex(null)}
                >
                    {[0, 1, 2, 3].map((line) => {
                        const y = paddingTop + (line * innerHeight) / 3;
                        return <line key={line} x1={paddingX} x2={width - paddingX} y1={y} y2={y} stroke="#232323" strokeWidth="1" />;
                    })}
                    <polyline points={tokenPolyline} fill="none" stroke="#C7C7C7" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                    <polyline points={linePolyline} fill="none" stroke="#474747" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                    {points.map((point, index) => (
                        <g key={point.key}>
                            <line x1={point.x} x2={point.x} y1={paddingTop} y2={height - paddingBottom + 8} stroke="transparent" strokeWidth="34" onMouseEnter={() => setHoveredIndex(index)} />
                            <circle cx={point.x} cy={point.tokenY} r={hoveredIndex === index ? 4.5 : 3} fill="#C7C7C7" />
                            <circle cx={point.x} cy={point.lineY} r={hoveredIndex === index ? 4.5 : 3} fill="#474747" />
                            <text x={point.x} y={height - 12} textAnchor="middle" fill="#727272" fontSize="11">
                                {point.date}
                            </text>
                        </g>
                    ))}
                </svg>
            </div>
        </section>
    );
}

function UsageCalendar({ usage }: { usage: UsageRollup[] }) {
    const { weeks, monthLabels } = buildUsageCalendar(usage);
    const hasUsage = usage.some((item) => Number(item.action_count || 0) > 0);

    return (
        <section className="rounded-xl bg-[#0b0b0b] p-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <SectionTitle icon="calendar" title="Usage over time" />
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
                <p className="mt-4 rounded-xl bg-black p-4 text-sm text-[#8a8a8a]">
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
                <MetricCard icon="tokens" label="Input tokens" value={formatCompactNumber(totalInput)} />
                <MetricCard icon="tokens" label="Output tokens" value={formatCompactNumber(totalOutput)} />
                <MetricCard icon="tokens" label="Cached tokens" value={formatCompactNumber(totalCached)} />
                <MetricCard icon="activity" label="Security reviews" value={formatNumber(totalReviews)} />
            </div>
            <UsageCalendar usage={usage} />
            <section className="rounded-xl bg-[#0b0b0b] p-5">
                <SectionTitle icon="tokens" title="Token balance" />
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <MetricCard icon="tokens" label="Included" value={formatCompactNumber(account?.included_tokens)} />
                    <MetricCard icon="activity" label="Used" value={formatCompactNumber(account?.used_tokens)} />
                    <MetricCard icon="plans" label="Remaining" value={formatCompactNumber(account?.remaining_tokens)} />
                </div>
            </section>
        </div>
    );
}

function SettingsTab({
    user,
    account,
    subscription,
    plans,
    payments,
    currentPlan,
    onUpdateName,
    onUpdateProfilePicture,
}: {
    user: DashboardUser | null;
    account: IndividualAccount | null;
    subscription: SubscriptionSummary | null;
    plans: Plan[];
    payments: Payment[];
    currentPlan: string;
    onUpdateName: (name: string) => Promise<{ ok: boolean; error?: string }>;
    onUpdateProfilePicture: (file: File) => Promise<{ ok: boolean; error?: string; avatarUrl?: string }>;
}) {
    const [accountName, setAccountName] = useState(user?.name || "");
    const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || "");
    const [saving, setSaving] = useState(false);
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    const [message, setMessage] = useState("");
    const [avatarMessage, setAvatarMessage] = useState("");
    const currentPlanData = plans.find((plan) => plan.slug === currentPlan);
    const totalPaidUsdCents = payments
        .filter((payment) => payment.status === "captured")
        .reduce((sum, payment) => sum + toUsdCents(payment.amount_cents, payment.currency), 0);
    const latestPayment = payments.find((payment) => payment.status === "captured") || payments[0];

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

    const uploadProfilePicture = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;

        setAvatarMessage("");
        setUploadingAvatar(true);
        const result = await onUpdateProfilePicture(file);
        setUploadingAvatar(false);

        if (!result.ok || !result.avatarUrl) {
            setAvatarMessage(result.error || "Could not update profile picture.");
            return;
        }

        setAvatarUrl(result.avatarUrl);
        setAvatarMessage("Profile picture updated.");
    };

    return (
        <section className="mt-6 rounded-xl bg-[#0b0b0b] p-5">
            <SectionTitle icon="settings" title="Settings" />

            <div className="mt-5 border-b border-white/10 pb-5">
                <p className="text-sm font-medium text-white">Profile picture</p>
                <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center">
                    {avatarUrl ? (
                        <img src={avatarUrl} alt="Profile" draggable={false} className="h-16 w-16 rounded-xl object-cover" />
                    ) : (
                        <span className="grid h-16 w-16 place-items-center rounded-xl bg-white text-lg font-medium uppercase text-black">
                            {user?.name?.slice(0, 1) || "N"}
                        </span>
                    )}
                    <div>
                        <label className="inline-flex cursor-pointer items-center justify-center rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-[#d9d9d9]">
                            {uploadingAvatar ? "Uploading..." : "Upload from computer"}
                            <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp,image/gif"
                                className="sr-only"
                                disabled={uploadingAvatar}
                                onChange={uploadProfilePicture}
                            />
                        </label>
                        <p className="mt-2 text-xs leading-5 text-[#8a8a8a]">PNG, JPG, WebP, or GIF. Max 5 MB.</p>
                        {avatarMessage ? <p className="mt-2 text-sm text-[#8a8a8a]">{avatarMessage}</p> : null}
                    </div>
                </div>
            </div>

            <form onSubmit={submitName} className="border-b border-white/10 py-5">
                <label htmlFor="account-name" className="text-sm font-medium text-white">Account name</label>
                <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                    <input
                        id="account-name"
                        value={accountName}
                        onChange={(event) => setAccountName(event.target.value)}
                        className="min-h-10 flex-1 rounded-lg bg-black px-3 py-2 text-sm text-white outline-none transition placeholder:text-[#5f5f5f] focus:border-white/30"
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
                        <div>
                            <span className="text-[#d7d7d7]">{getPlanLabel(currentPlan)}</span>
                            {currentPlanData ? (
                                <p className="mt-1 text-xs text-[#8a8a8a]">
                                    {formatCompactNumber(currentPlanData.included_tokens)} included tokens per {currentPlanData.interval}
                                </p>
                            ) : null}
                        </div>
                        <Link
                            href="/pricing"
                            className="inline-flex w-max items-center justify-center gap-2 rounded-lg bg-[#1E1E1E] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#2a2a2a]"
                        >
                            <UiIcon name="plans" />
                            Check out plans
                        </Link>
                    </div>
                </div>
                <div className="grid gap-1 py-4 text-sm sm:grid-cols-[220px_1fr]">
                    <span className="text-[#8a8a8a]">Subscription</span>
                    <span className="text-[#d7d7d7]">{formatStatus(subscription?.status || account?.subscription_status)}</span>
                </div>
                <div className="grid gap-1 py-4 text-sm sm:grid-cols-[220px_1fr]">
                    <span className="text-[#8a8a8a]">Token balance</span>
                    <span className="text-[#d7d7d7]">
                        {formatCompactNumber(account?.remaining_tokens)} remaining of {formatCompactNumber(account?.included_tokens)} included
                    </span>
                </div>
                <div className="grid gap-1 py-4 text-sm sm:grid-cols-[220px_1fr]">
                    <span className="text-[#8a8a8a]">Used tokens</span>
                    <span className="text-[#d7d7d7]">{formatCompactNumber(account?.used_tokens)}</span>
                </div>
                <div className="grid gap-1 py-4 text-sm sm:grid-cols-[220px_1fr]">
                    <span className="text-[#8a8a8a]">Current period</span>
                    <span className="text-[#d7d7d7]">
                        {subscription?.current_period_start && subscription?.current_period_end
                            ? `${formatLongDate(subscription.current_period_start)} to ${formatLongDate(subscription.current_period_end)}`
                            : account?.current_period_start && account?.current_period_end
                                ? `${formatLongDate(account.current_period_start)} to ${formatLongDate(account.current_period_end)}`
                                : "Not active"}
                    </span>
                </div>
                <div className="grid gap-1 py-4 text-sm sm:grid-cols-[220px_1fr]">
                    <span className="text-[#8a8a8a]">Next billing</span>
                    <span className="text-[#d7d7d7]">{formatLongDate(subscription?.next_billing_at || account?.next_billing_at)}</span>
                </div>
                <div className="grid gap-1 py-4 text-sm sm:grid-cols-[220px_1fr]">
                    <span className="text-[#8a8a8a]">Total paid</span>
                    <span className="text-[#d7d7d7]">{formatMoney(totalPaidUsdCents, "USD")} USD equivalent</span>
                </div>
                <div className="grid gap-1 py-4 text-sm sm:grid-cols-[220px_1fr]">
                    <span className="text-[#8a8a8a]">Latest payment</span>
                    <span className="text-[#d7d7d7]">
                        {latestPayment ? `${formatPaymentAmount(latestPayment.amount_cents, latestPayment.currency)} · ${formatStatus(latestPayment.status)}` : "No payment recorded"}
                    </span>
                </div>
            </div>
        </section>
    );
}

function OrganisationTab({
    organizations,
    onCreateOrganisation,
    onLoadInvitations,
    onAcceptInvitation,
}: {
    organizations: Organization[];
    onCreateOrganisation: (name: string) => Promise<{ ok: boolean; error?: string; organization?: Organization }>;
    onLoadInvitations: () => Promise<{ ok: boolean; error?: string; invitations: PendingInvitation[] }>;
    onAcceptInvitation: (invitationId: string) => Promise<{ ok: boolean; error?: string; organizationId?: string }>;
}) {
    const router = useRouter();
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [organisationName, setOrganisationName] = useState("");
    const [message, setMessage] = useState("");
    const [creating, setCreating] = useState(false);
    const [invitations, setInvitations] = useState<PendingInvitation[]>([]);
    const [loadingInvitations, setLoadingInvitations] = useState(true);
    const [acceptingInviteId, setAcceptingInviteId] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        queueMicrotask(() => {
            if (!cancelled) setLoadingInvitations(true);
        });
        onLoadInvitations().then((result) => {
            if (cancelled) return;
            setLoadingInvitations(false);
            if (!result.ok || result.error) {
                setMessage(result.error || "Could not load organisation invitations.");
            }
            setInvitations(result.invitations);
        });

        return () => {
            cancelled = true;
        };
    }, [onLoadInvitations]);

    const submitOrganisation = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setMessage("");
        setCreating(true);

        const result = await onCreateOrganisation(organisationName);
        setCreating(false);

        if (!result.ok || !result.organization) {
            setMessage(result.error || "Could not create organisation.");
            return;
        }

        setOrganisationName("");
        setShowCreateForm(false);
        setMessage("Organisation created. Open it to manage members, billing, usage, and credits.");
    };

    const acceptInvite = async (invitation: PendingInvitation) => {
        setMessage("");
        setAcceptingInviteId(invitation.id);
        const result = await onAcceptInvitation(invitation.id);
        setAcceptingInviteId(null);

        if (!result.ok || !result.organizationId) {
            setMessage(result.error || "Could not accept invitation.");
            return;
        }

        setInvitations((current) => current.filter((item) => item.id !== invitation.id));
        router.push(`/dashboard/organizations/${result.organizationId}`);
    };

    return (
        <div className="mt-6 space-y-6">
            <section className="rounded-xl bg-[#0b0b0b] p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <SectionTitle icon="team" title="Organisation" />
                        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#8a8a8a]">
                            Keep personal usage separate from company work. Each organisation gets its own members, roles, credits, billing, and usage visibility.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowCreateForm(true)}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-[#d9d9d9]"
                    >
                        <UiIcon name="plus" />
                        Add organisation
                    </button>
                </div>

                {message ? (
                    <p className="mt-4 rounded-xl bg-black p-4 text-sm text-[#d7d7d7]">{message}</p>
                ) : null}

                {loadingInvitations ? (
                    <p className="mt-4 text-sm text-[#8a8a8a]">Checking pending organisation invitations...</p>
                ) : invitations.length > 0 ? (
                    <div className="mt-5 rounded-xl bg-black p-4">
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <h3 className="text-sm font-medium text-white">Pending invitations</h3>
                                <p className="mt-1 text-xs text-[#8a8a8a]">Accept an invitation to make the organisation appear in your workspace list.</p>
                            </div>
                            <span className="rounded-lg bg-[#171717] px-3 py-1 text-xs text-[#b8b8b8]">{invitations.length} waiting</span>
                        </div>
                        <div className="mt-4 grid gap-3 lg:grid-cols-2">
                            {invitations.map((invitation) => (
                                <div key={invitation.id} className="rounded-xl bg-[#0b0b0b] p-4">
                                    <p className="text-sm font-medium text-white">{invitation.organization?.name || "Organisation invite"}</p>
                                    <p className="mt-1 text-xs text-[#8a8a8a]">Role: {formatStatus(invitation.role)} · expires {formatLongDate(invitation.expires_at)}</p>
                                    <button
                                        type="button"
                                        onClick={() => acceptInvite(invitation)}
                                        disabled={acceptingInviteId === invitation.id}
                                        className="mt-4 rounded-lg bg-white px-3 py-2 text-xs font-medium text-black transition hover:bg-[#d9d9d9] disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {acceptingInviteId === invitation.id ? "Accepting..." : "Accept invitation"}
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : null}

                {organizations.length > 0 ? (
                    <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {organizations.map((organization) => (
                            <Link
                                key={organization.id}
                                href={`/dashboard/organizations/${organization.id}`}
                                className="group overflow-hidden rounded-xl bg-black transition hover:bg-[#111111]"
                            >
                                <div className="relative h-28 overflow-hidden bg-[#111111]">
                                    <img
                                        src="/images/enter.svg"
                                        alt=""
                                        draggable={false}
                                        className="h-full w-full object-cover opacity-70 transition duration-300 group-hover:scale-[1.03] group-hover:opacity-85"
                                    />
                                    <div className="absolute inset-0 bg-black/35" />
                                    <span className="absolute left-4 top-4 grid h-11 w-11 place-items-center rounded-xl bg-black/80 text-sm font-medium uppercase text-white ring-1 ring-white/10">
                                        {organization.name.slice(0, 2)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-4 p-4">
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium text-white">{organization.name}</p>
                                        <p className="mt-1 text-xs text-[#8a8a8a]">
                                            {organization.seat_count} member{organization.seat_count === 1 ? "" : "s"} · {formatStatus(organization.subscription_status)}
                                        </p>
                                    </div>
                                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#171717] text-[#b8b8b8] transition group-hover:bg-white group-hover:text-black" aria-hidden="true">
                                        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                                            <path d="M7.5 4.5 13 10l-5.5 5.5" />
                                        </svg>
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </div>
                ) : (
                    <div className="mt-5 rounded-xl bg-black p-8 text-center">
                        <div className="mx-auto grid h-16 w-16 place-items-center rounded-xl bg-[#171717] text-white">
                            <UiIcon name="team" className="h-6 w-6" />
                        </div>
                        <h3 className="mt-5 text-lg font-medium text-white">Create your first organisation</h3>
                        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#8a8a8a]">
                            Use organisations when a company, client, or team should own credits and billing while individual members keep their own accounts.
                        </p>
                        <button
                            type="button"
                            onClick={() => setShowCreateForm(true)}
                            className="mt-5 rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-[#d9d9d9]"
                        >
                            Add organisation
                        </button>
                    </div>
                )}
            </section>

            <section className="grid gap-3 md:grid-cols-3">
                {[
                    ["tokens", "Shared credits", "One billing owner can pay for a pool of Nap credits and distribute access through organisation roles."],
                    ["team", "Invite approval", "New people receive an invitation first. They only join after accepting from their own account."],
                    ["activity", "Managed visibility", "Owners can view usage per member, billing periods, active seats, and spending from the organisation page."],
                ].map(([icon, title, copy]) => (
                    <div key={title} className="rounded-xl bg-[#0b0b0b] p-4">
                        <div className="flex items-center gap-2 text-white">
                            <UiIcon name={icon as IconName} />
                            <h3 className="text-sm font-medium">{title}</h3>
                        </div>
                        <p className="mt-2 text-sm leading-6 text-[#8a8a8a]">{copy}</p>
                    </div>
                ))}
            </section>

            {showCreateForm ? (
                <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 px-4 backdrop-blur-sm">
                    <form onSubmit={submitOrganisation} className="w-full max-w-md rounded-xl bg-[#0b0b0b] p-5 shadow-[0_28px_90px_rgba(0,0,0,0.7)]">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <h3 className="text-lg font-medium text-white">New organisation</h3>
                                <p className="mt-2 text-sm leading-6 text-[#8a8a8a]">Choose the workspace name first. After it is created, you can open it to add members, billing, usage, and credits.</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowCreateForm(false)}
                                className="rounded-lg px-2 py-1 text-[#8a8a8a] hover:bg-white/[0.06] hover:text-white"
                                aria-label="Close organisation modal"
                            >
                                ×
                            </button>
                        </div>
                        <label htmlFor="organisation-name" className="mt-5 block text-sm font-medium text-white">Organisation name</label>
                        <input
                            id="organisation-name"
                            value={organisationName}
                            onChange={(event) => setOrganisationName(event.target.value)}
                            placeholder="Acme Engineering"
                            autoFocus
                            className="mt-2 min-h-11 w-full rounded-lg bg-black px-3 py-2 text-sm text-white outline-none transition placeholder:text-[#5f5f5f] focus:ring-1 focus:ring-white/20"
                        />
                        <div className="mt-5 flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setShowCreateForm(false)}
                                className="rounded-lg bg-[#171717] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#222222]"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={creating}
                                className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-[#d9d9d9] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {creating ? "Creating..." : "Create organisation"}
                            </button>
                        </div>
                    </form>
                </div>
            ) : null}
        </div>
    );
}

function SpendingTab({ account, payments, usage }: { account: IndividualAccount | null; payments: Payment[]; usage: UsageRollup[] }) {
    const totalPaid = payments
        .filter((payment) => payment.status === "captured")
        .reduce((sum, payment) => sum + toUsdCents(payment.amount_cents, payment.currency), 0);
    const usageSpend = usage.reduce((sum, item) => sum + Number(item.cost_cents || 0), 0);
    const remainingPaymentBalance = Math.max(totalPaid - usageSpend, 0);
    const remainingTokens = Number(account?.remaining_tokens || 0);

    return (
        <div className="mt-6 space-y-6">
            <div className="grid gap-3 md:grid-cols-3">
                <MetricCard icon="billing" label="Payment balance remaining" value={`${formatMoney(remainingPaymentBalance, "USD")} USD`} />
                <MetricCard icon="spend" label="Usage cost tracked" value={`${formatMoney(usageSpend, "USD")} USD`} />
                <MetricCard icon="tokens" label="Tokens remaining" value={formatCompactNumber(remainingTokens)} />
            </div>
            <InfoPanel
                title="Spending summary"
                rows={[
                    ["Captured payments", `${formatMoney(totalPaid, "USD")} USD`],
                    ["Usage deducted", `${formatMoney(usageSpend, "USD")} USD`],
                    ["Remaining paid balance", `${formatMoney(remainingPaymentBalance, "USD")} USD`],
                ]}
            />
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
                    ["Subscription", formatStatus(account?.subscription_status)],
                ]}
            />
            <section className="rounded-xl bg-[#0b0b0b] p-5">
                <SectionTitle icon="billing" title="Billing periods" />
                {billingPeriods.length > 0 ? (
                    <div className="mt-4 divide-y divide-white/10">
                        {billingPeriods.map((period) => (
                            <div key={period.id} className="grid gap-2 py-4 text-sm sm:grid-cols-[1fr_auto_auto] sm:items-center">
                                <span className="text-[#d7d7d7]">{formatLongDate(period.period_start)} to {formatLongDate(period.period_end)}</span>
                                <span className="text-[#8a8a8a]">{formatMoney(period.amount_paid_cents)}</span>
                                <span className="text-[#8a8a8a]">{formatStatus(period.status)}</span>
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
        <section className="mt-6 rounded-xl bg-[#0b0b0b] p-5">
            <SectionTitle icon={title === "Invoices" ? "invoice" : "billing"} title={title} />
            {payments.length > 0 ? (
                <div className="mt-4 divide-y divide-white/10">
                    {payments.map((payment) => (
                        <div key={payment.id} className="grid gap-2 py-4 text-sm sm:grid-cols-[1fr_auto_auto] sm:items-center">
                            <span className="text-[#d7d7d7]">{payment.provider} payment</span>
                            <span className="text-[#8a8a8a]">{formatPaymentAmount(payment.amount_cents, payment.currency)}</span>
                            <span className="text-[#8a8a8a]">{formatStatus(payment.status)} · {formatLongDate(payment.paid_at || payment.created_at)}</span>
                        </div>
                    ))}
                </div>
            ) : <EmptyState text={emptyText} />}
        </section>
    );
}

function InfoPanel({ title, rows }: { title: string; rows: [string, string][] }) {
    return (
        <section className="mt-6 rounded-xl bg-[#0b0b0b] p-5">
            <SectionTitle icon={title === "Billing" ? "billing" : "settings"} title={title} />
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

function MetricCard({ icon, label, value }: { icon: IconName; label: string; value: string }) {
    return (
        <article className="rounded-xl bg-[#0b0b0b] p-5">
            <p className="flex items-center gap-2 text-sm text-[#8a8a8a]">
                <UiIcon name={icon} className="h-3.5 w-3.5" />
                {label}
            </p>
            <p className="mt-3 text-3xl font-medium tracking-[-0.04em] text-white">{value}</p>
        </article>
    );
}

function EmptyState({ text }: { text: string }) {
    return <p className="mt-4 rounded-xl bg-black p-4 text-sm text-[#8a8a8a]">{text}</p>;
}
