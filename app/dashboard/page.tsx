"use client";

import AppleSpinner from "@/components/appleSpinner";
import { assetPath } from "@/lib/assets";
import { demoAuthBypassEnabled } from "@/lib/demo-auth";
import { getAvatarUrlFromUser, getDisplayNameFromUser } from "@/lib/profile";
import { getPublicPlanPricing } from "@/lib/pricing";
import { createSupabaseBrowserClient, getSupabaseSessionSafely, isSupabaseConfigured } from "@/lib/supabase/client";
import Link from "next/link";
import { Work_Sans } from "next/font/google";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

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
    exact_total_tokens?: number;
    cost_cents: number;
    billable_cost_cents?: number;
    action_count: number;
    security_review_count: number;
};

type UsageEvent = {
    id: string;
    public_model_slug: string | null;
    model_name: string | null;
    input_tokens: number | null;
    output_tokens: number | null;
    cached_tokens: number | null;
    billable_tokens: number | null;
    exact_total_tokens: number | null;
    cost_cents: number | null;
    billable_cost_cents: number | null;
    status: string | null;
    created_at: string;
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

type AccessGrant = {
    id: string;
    account_kind: "individual" | "organization";
    profile_id: string | null;
    organization_id: string | null;
    status: string;
    seat_limit: number | null;
    usage_budget_cents: number | null;
    usage_used_cents: number | null;
    usage_reserved_cents: number | null;
    period_start: string | null;
    period_end: string | null;
    metadata: Record<string, unknown> | null;
    created_at: string;
};

type Invoice = {
    id: string;
    invoice_number: string | null;
    status: string;
    currency: string;
    amount_cents: number;
    seats: number | null;
    period_start: string | null;
    period_end: string | null;
    issued_at: string;
    due_at: string | null;
    paid_at: string | null;
    hosted_invoice_url: string | null;
    pdf_url: string | null;
};

type EntitlementSummary = {
    planSlug: string;
    planName: string;
    status: string;
    periodStart: string | null;
    periodEnd: string | null;
    budgetCents: number;
    usedCents: number;
    reservedCents: number;
    remainingCents: number;
    exactTokens: number;
    requestCount: number;
    seats: number;
    currency: string;
};

type DashboardState = "no_access" | "access_active_no_usage" | "access_active_with_usage" | "organization_setup_needed";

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
    accessGrant: AccessGrant | null;
    dashboardState: DashboardState;
    plans: Plan[];
    usage: UsageRollup[];
    usageEvents: UsageEvent[];
    payments: Payment[];
    billingPeriods: BillingPeriod[];
    invoices: Invoice[];
    organizations: Organization[];
    entitlement: EntitlementSummary | null;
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
    { id: "members", label: "Organization" },
    { id: "usage", label: "Usage" },
    { id: "spending", label: "Spending" },
    { id: "billing", label: "Billing & invoices" },
    { id: "invoices", label: "Invoices" },
];

const dashboardNavGroups: Array<Array<{ label: string; icon: IconName; tab?: DashboardTab; href?: string; locked?: boolean }>> = [
    [
        { label: "Overview", icon: "activity", tab: "overview" },
        { label: "Organization", icon: "team", tab: "members", locked: true },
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

const headerlessDashboardTabs: DashboardTab[] = ["overview", "members", "settings", "usage", "billing", "invoices"];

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

function formatModelDisplayName(model: string) {
    const labels: Record<string, string> = {
        "gpt-5.5": "GPT 5.5",
        "gpt-5.4": "GPT 5.4",
        "gpt-5.4-mini": "GPT 5.4 Mini",
        "gpt-5.3-codex": "GPT 5.3 Codex",
        "claude-opus-4-8": "Claude Opus 4.8",
        "claude-opus-4.8": "Claude Opus 4.8",
        "claude-opus-4-7": "Claude Opus 4.8",
        "claude-sonnet-4-7": "Claude Sonnet 4.7",
        "claude-sonnet-4-6": "Claude Sonnet 4.7",
        "claude-sonnet-4.6": "Claude Sonnet 4.6",
        "minimax-m3": "MiniMax M3",
        "minimax-m2.7": "MiniMax M2.7",
        "MiniMax-M3": "MiniMax M3",
        "MiniMax-M2.7": "MiniMax M2.7",
    };
    if (labels[model]) return labels[model];
    return model
        .replace(/-/g, " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatStatus(status?: string | null) {
    if (!status) return "Not active";
    return status
        .split("_")
        .map((part) => part.slice(0, 1).toUpperCase() + part.slice(1))
        .join(" ");
}

function getPlanLabel(planSlug?: string | null) {
    if (!planSlug || planSlug === "hobby") return "Hobby";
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

const dashboardSidebarIconPaths: Partial<Record<IconName, string>> = {
    activity: "/icons/dashboard/overview.svg",
    team: "/icons/dashboard/organisation.svg",
    settings: "/icons/dashboard/settings.svg",
    tokens: "/icons/dashboard/usage.svg",
    billing: "/icons/dashboard/billings.svg",
    docs: "/icons/dashboard/docs.svg",
    contact: "/icons/dashboard/contact.svg",
};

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

function DashboardSidebarIcon({ name, className = "h-[15px] w-[15px]" }: { name: IconName; className?: string }) {
    const src = dashboardSidebarIconPaths[name];

    if (!src) {
        return <UiIcon name={name} className={className} />;
    }

    return (
        <span
            aria-hidden="true"
            className={`${className} shrink-0 bg-current transition-colors`}
            style={{
                WebkitMask: `url(${assetPath(src)}) center / contain no-repeat`,
                mask: `url(${assetPath(src)}) center / contain no-repeat`,
            }}
        />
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

function getDashboardUsageSummary(data: DashboardData) {
    if (data.entitlement) {
        const entitlement = data.entitlement;
        return {
            tokensUsed: entitlement.exactTokens,
            requestsMade: entitlement.requestCount,
            usedCostCents: entitlement.usedCents,
            budgetCents: entitlement.budgetCents,
            currency: entitlement.currency,
            progressPercent: entitlement.budgetCents > 0 ? Math.min(100, (entitlement.usedCents / entitlement.budgetCents) * 100) : 0,
            planName: entitlement.planName,
            periodEnd: entitlement.periodEnd,
        };
    }
    const rollupTokens = data.usage.reduce((sum, item) => sum + Number(item.billable_tokens || 0), 0);
    const eventTokens = data.usageEvents.reduce((sum, item) => sum + Number(item.billable_tokens || item.exact_total_tokens || 0), 0);
    const rollupCostCents = data.usage.reduce((sum, item) => sum + Number(item.cost_cents || 0), 0);
    const eventCostCents = data.usageEvents.reduce((sum, item) => sum + Number(item.billable_cost_cents ?? item.cost_cents ?? 0), 0);
    const rollupRequests = data.usage.reduce((sum, item) => sum + Number(item.action_count || 0), 0);
    const billingPeriod = data.billingPeriods[0] || null;
    const currency = data.subscription?.currency || data.payments[0]?.currency || "USD";
    const grantBudgetCents = Number(data.accessGrant?.usage_budget_cents || 0);
    const grantUsedCents = Number(data.accessGrant?.usage_used_cents || 0);
    const budgetCents = Number(
        grantBudgetCents
        || billingPeriod?.amount_paid_cents
        || billingPeriod?.amount_due_cents
        || data.subscription?.amount_cents
        || 0
    );
    const usedCostCents = Math.max(grantUsedCents, rollupCostCents, eventCostCents);
    const tokensUsed = rollupTokens || eventTokens;
    const requestsMade = rollupRequests || data.usageEvents.length || Number(billingPeriod?.action_count || 0);
    const progressPercent = budgetCents > 0 ? Math.min(100, Math.max(0, (usedCostCents / budgetCents) * 100)) : 0;
    const planName = data.account?.plan_slug ? data.account.plan_slug.replace(/(^|-)([a-z])/g, (_, prefix: string, letter: string) => `${prefix ? " " : ""}${letter.toUpperCase()}`) : "Manual";

    return {
        tokensUsed,
        requestsMade,
        usedCostCents,
        budgetCents,
        currency,
        progressPercent,
        planName,
        periodEnd: data.account?.current_period_end || data.subscription?.current_period_end || billingPeriod?.period_end || null,
    };
}

function hasDashboardAccess(data: DashboardData) {
    return data.dashboardState !== "no_access";
}

function hasDashboardUsage(data: DashboardData) {
    return data.dashboardState === "access_active_with_usage";
}

const demoUser: DashboardUser = {
    id: "demo-profile",
    email: "demo@nap-code.com",
    name: "Nap Demo",
};

export default function DashboardPage() {
    const router = useRouter();
    const [user, setUser] = useState<DashboardUser | null>(null);
    const [dashboardData, setDashboardData] = useState<DashboardData>({
        account: null,
        subscription: null,
        accessGrant: null,
        dashboardState: "no_access",
        plans: [],
        usage: [],
        usageEvents: [],
        payments: [],
        billingPeriods: [],
        invoices: [],
        organizations: [],
        entitlement: null,
    });
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");
    const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
    const [accountMenuOpen, setAccountMenuOpen] = useState(false);
    const [inviteLinkHandled, setInviteLinkHandled] = useState(false);
    const [usageEventsLoaded, setUsageEventsLoaded] = useState(false);
    const [usageEventsLoading, setUsageEventsLoading] = useState(false);
    const accountMenuRef = useRef<HTMLDivElement | null>(null);
    const configured = isSupabaseConfigured();

    const supabase = useMemo(() => {
        if (!configured) return null;
        return createSupabaseBrowserClient();
    }, [configured]);

    useEffect(() => {
        if (!accountMenuOpen) return;

        const closeOnOutsidePointer = (event: PointerEvent) => {
            const target = event.target;

            if (!(target instanceof Node)) return;
            if (accountMenuRef.current?.contains(target)) return;

            setAccountMenuOpen(false);
        };

        document.addEventListener("pointerdown", closeOnOutsidePointer);

        return () => {
            document.removeEventListener("pointerdown", closeOnOutsidePointer);
        };
    }, [accountMenuOpen]);

    useEffect(() => {
        const loadDashboard = async () => {
            try {
                if (!supabase) {
                    setLoading(false);
                    return;
                }

                const session = await getSupabaseSessionSafely(supabase);
                const sessionUser = session?.user;

                if (!sessionUser) {
                    router.replace("/login");
                    return;
                }

                const accessToken = session?.access_token;
                if (accessToken) {
                    fetch("/api/auth/sync-profile", {
                        method: "POST",
                        headers: {
                            Authorization: `Bearer ${accessToken}`,
                        },
                    }).catch(() => undefined);
                }

                const dashboardResponse = await fetch("/api/dashboard", {
                    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
                });

                if (!dashboardResponse.ok) {
                    const result = await dashboardResponse.json().catch(() => null) as { error?: string } | null;
                    setErrorMessage(result?.error || "Could not load dashboard data.");
                    setLoading(false);
                    return;
                }

                const result = await dashboardResponse.json() as { user: DashboardUser; data: DashboardData };
                setUser(result.user || {
                    id: sessionUser.id,
                    email: sessionUser.email ?? "user@nap-code.com",
                    name: getDisplayNameFromUser(sessionUser),
                    avatarUrl: getAvatarUrlFromUser(sessionUser) || undefined,
                });
                setDashboardData(result.data);
                setUsageEventsLoaded(false);
                setLoading(false);
            } catch {
                setErrorMessage("Could not load dashboard data.");
                setLoading(false);
            }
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
            const session = await getSupabaseSessionSafely(supabase);
            const accessToken = session?.access_token;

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
        const session = await getSupabaseSessionSafely(supabase);
        return session?.access_token || null;
    };

    const downloadDashboardFile = async (path: string, filename: string) => {
        const accessToken = await getAccessToken();
        if (!accessToken) return setErrorMessage("Login required.");
        const response = await fetch(path, { headers: { Authorization: `Bearer ${accessToken}` } });
        if (!response.ok) return setErrorMessage("Could not download dashboard data.");
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = filename;
        anchor.click();
        URL.revokeObjectURL(url);
    };

    const deleteAccount = async (confirmationName: string) => {
        if (demoAuthBypassEnabled) {
            return { ok: false, error: "Demo accounts cannot be deleted." };
        }

        const accessToken = await getAccessToken();
        if (!accessToken) {
            return { ok: false, error: "Login required." };
        }

        const response = await fetch("/api/account/delete", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({ confirmationName }),
        });
        const result = await response.json();

        if (!response.ok) {
            return { ok: false, error: result.error || "Could not delete account." };
        }

        await supabase?.auth.signOut();
        router.replace("/");
        return { ok: true };
    };

    useEffect(() => {
        if (activeTab !== "usage" || usageEventsLoaded || usageEventsLoading) return;
        if (demoAuthBypassEnabled) {
            setUsageEventsLoaded(true);
            return;
        }
        if (!supabase) return;

        let cancelled = false;

        const loadUsageEvents = async () => {
            setUsageEventsLoading(true);
            try {
                const accessToken = await getAccessToken();

                if (!accessToken) {
                    if (!cancelled) {
                        setUsageEventsLoading(false);
                        router.replace("/login");
                    }
                    return;
                }

                const response = await fetch("/api/dashboard/usage-events", {
                    headers: { Authorization: `Bearer ${accessToken}` },
                });

                if (!cancelled) {
                    if (response.ok) {
                        const result = await response.json() as { usageEvents?: UsageEvent[] };
                        setDashboardData((current) => ({
                            ...current,
                            usageEvents: result.usageEvents || [],
                        }));
                        setUsageEventsLoaded(true);
                    } else {
                        setErrorMessage("Could not load detailed usage events.");
                    }

                    setUsageEventsLoading(false);
                }
            } catch {
                if (!cancelled) {
                    setErrorMessage("Could not load detailed usage events.");
                    setUsageEventsLoading(false);
                }
            }
        };

        loadUsageEvents();

        return () => {
            cancelled = true;
        };
    }, [activeTab, router, supabase, usageEventsLoaded, usageEventsLoading]);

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
            <header className="fixed inset-x-0 top-0 z-50 flex min-h-12 w-full items-center justify-between bg-black site-x-padding py-3 lg:h-12 lg:py-0">
                <Link href="/" aria-label="Nap home">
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

            <div className="min-h-screen site-x-padding pt-20">
                <div className="lg:grid lg:min-h-[calc(100vh-5rem)] lg:grid-cols-[232px_minmax(0,1fr)] lg:gap-20">
                <aside className="flex flex-col border-b border-white/10 bg-black py-3 lg:sticky lg:top-20 lg:h-[calc(100vh-5rem)] lg:border-b-0">
                    <div ref={accountMenuRef} className="relative">
                        <div className="flex items-center gap-2.5 px-3 py-2">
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
                                    <circle cx="5" cy="10" r="1.2" />
                                    <circle cx="10" cy="10" r="1.2" />
                                    <circle cx="15" cy="10" r="1.2" />
                                </svg>
                            </button>
                        </div>

                        {accountMenuOpen ? (
                            <div className="absolute right-3 top-[calc(100%+10px)] z-30 w-[min(196px,calc(100vw-2rem))] overflow-visible rounded-xl bg-[#0f0f0f] p-2 shadow-[0_24px_70px_rgba(0,0,0,0.74)] ring-1 ring-white/[0.08]">
                                <Link href="/pricing" className="flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-[#d7d7d7] transition hover:bg-[#151515] hover:text-white">
                                    <UiIcon name="plans" />
                                    Upgrade to Pro
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setActiveTab("settings");
                                        setAccountMenuOpen(false);
                                    }}
                                    className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm text-[#d7d7d7] transition hover:bg-[#151515] hover:text-white"
                                >
                                    <UiIcon name="settings" />
                                    Profile
                                </button>
                                <div className="group/help relative">
                                    <button
                                        type="button"
                                        className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm text-[#d7d7d7] transition hover:bg-[#151515] hover:text-white"
                                    >
                                        <UiIcon name="help" />
                                        Help
                                        <svg viewBox="0 0 20 20" className="ml-auto h-3.5 w-3.5 text-[#777] transition group-hover/help:text-white" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                                            <path d="m7.5 4.5 5 5.5-5 5.5" />
                                        </svg>
                                    </button>
                                    <div className="absolute left-[calc(100%+8px)] top-0 hidden w-40 rounded-xl bg-[#0f0f0f] p-2 shadow-[0_24px_70px_rgba(0,0,0,0.74)] ring-1 ring-white/[0.08] group-hover/help:grid group-focus-within/help:grid">
                                        <Link href="/docs" className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-[#d7d7d7] transition hover:bg-[#151515] hover:text-white">
                                            <UiIcon name="docs" className="h-3.5 w-3.5" />
                                            Nap Docs
                                        </Link>
                                        <Link href="/enterprise" className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-[#d7d7d7] transition hover:bg-[#151515] hover:text-white">
                                            <UiIcon name="contact" className="h-3.5 w-3.5" />
                                            Contact Us
                                        </Link>
                                    </div>
                                </div>

                                <div className="my-1 h-px bg-white/[0.06]" />

                                <button
                                    type="button"
                                    onClick={signOut}
                                    className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm text-[#ff7777] transition hover:bg-[#151515]"
                                >
                                    <UiIcon name="logout" />
                                    Logout
                                </button>
                                </div>
                        ) : null}
                    </div>

                    <nav className="mt-16 text-sm">
                        {dashboardNavGroups.map((group, groupIndex) => (
                            <div key={groupIndex} className={groupIndex === 0 ? "space-y-0.5" : "mt-2.5 space-y-0.5 border-t-[0.5px] border-t-[#515151] pt-2.5"}>
                                {group.map((item) => {
                                    const locked = Boolean(item.locked);
                                    const active = item.tab && !locked ? activeTab === item.tab : false;
                                    const className = `group flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-left transition ${
                                        locked
                                            ? "cursor-not-allowed text-[#555]"
                                            : active
                                            ? "bg-[#151515] text-white"
                                            : "text-[#9a9a9a] hover:bg-white/[0.06] hover:text-white"
                                    }`;

                                    if (item.href) {
                                        return (
                                            <Link key={item.label} href={item.href} className={className}>
                                                <DashboardSidebarIcon name={item.icon} />
                                                {item.label}
                                                {item.label === "Docs" ? (
                                                    <img src={assetPath("/icons/dashboard/redirect.png")} alt="Open docs" className="ml-auto h-3 w-3 object-contain opacity-75 transition-opacity group-hover:opacity-100" />
                                                ) : null}
                                            </Link>
                                        );
                                    }

                                    return (
                                        <button
                                            key={item.label}
                                            type="button"
                                            onClick={() => !locked && item.tab && setActiveTab(item.tab)}
                                            disabled={locked}
                                            aria-disabled={locked}
                                            className={className}
                                        >
                                            <DashboardSidebarIcon name={item.icon} />
                                            {item.label}
                                        </button>
                                    );
                                })}
                            </div>
                        ))}
                    </nav>

                    <Link href="/" className="mb-6 mt-5 flex w-max items-center gap-2 rounded-lg px-2.5 py-1 text-sm text-[#d7d7d7] transition hover:bg-white/[0.06] hover:text-white lg:mb-8 lg:mt-auto">
                        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                            <path d="M12.5 5 7.5 10l5 5" />
                            <path d="M8 10h8" />
                        </svg>
                        <span>Go back</span>
                    </Link>
                </aside>

                <section className="py-6">
                    <header className={headerlessDashboardTabs.includes(activeTab) && !errorMessage ? "hidden" : "pb-2"}>
                        {!headerlessDashboardTabs.includes(activeTab) ? (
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

                    {activeTab === "overview" ? <OverviewTab data={dashboardData} onInviteMembers={() => router.push("/enterprise")} /> : null}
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
                            onSignOut={signOut}
                            onDeleteAccount={deleteAccount}
                        />
                    ) : null}
                    {activeTab === "members" ? (
                        <OrganisationTab
                            data={dashboardData}
                            onCreateOrganisation={createOrganisation}
                            onLoadMembers={loadOrganisationMembers}
                        />
                    ) : null}
                    {activeTab === "usage" ? <UsageTab data={dashboardData} user={user} usageEventsLoading={usageEventsLoading} onExport={() => downloadDashboardFile("/api/dashboard/export?kind=usage", "nap-usage.csv")} /> : null}
                    {activeTab === "spending" ? <SpendingTab account={dashboardData.account} payments={dashboardData.payments} usage={dashboardData.usage} /> : null}
                    {activeTab === "billing" ? <BillingOverviewTab data={dashboardData} onExport={() => downloadDashboardFile("/api/dashboard/export?kind=billing", "nap-billing.csv")} onInvoice={(id) => downloadDashboardFile(`/api/dashboard/invoices/${encodeURIComponent(id)}`, `nap-invoice-${id}.html`)} /> : null}
                </section>
                </div>
            </div>
        </main>
    );
}

function OverviewTab({ data, onInviteMembers }: { data: DashboardData; onInviteMembers: () => void }) {
    if (!hasDashboardAccess(data)) {
        return (
            <div className="mt-6">
                <DashboardEmptyState
                    title="Nap access is not active"
                    description="Your dashboard will show plan usage after Nap access is granted."
                />
            </div>
        );
    }

    return (
        <div className="mt-6 space-y-6">
            <OverviewStatsCard data={data} />

            {hasDashboardUsage(data) ? (
                <UsageOverviewGraph usage={data.usage} />
            ) : (
                <UsageEmptyCard />
            )}

            {data.organizations.length > 0 ? (
                <TeamShippingCard onInviteMembers={onInviteMembers} />
            ) : (
                <DashboardEmptyState
                    title="Your organisation, with Nap."
                    description="Create an organisation to invite members and share plan usage."
                    actionLabel="Create organisation"
                    onAction={onInviteMembers}
                />
            )}
        </div>
    );
}

function DashboardEmptyState({
    title,
    description,
    actionLabel,
    onAction,
}: {
    title: string;
    description: string;
    actionLabel?: string;
    onAction?: () => void;
}) {
    return (
        <section className="rounded-xl bg-[#151515] p-7 sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-xl font-bold tracking-[-0.035em] text-white">{title}</h2>
                    <p className="mt-2 max-w-xl text-sm leading-6 text-[#747474]">{description}</p>
                </div>
                {actionLabel && onAction ? (
                    <button
                        type="button"
                        onClick={onAction}
                        className="inline-flex w-fit items-center justify-center rounded-full bg-[#1C1C1C] px-5 py-2 text-sm font-medium text-[#919191] transition hover:bg-[#232323] hover:text-white"
                    >
                        {actionLabel}
                    </button>
                ) : null}
            </div>
        </section>
    );
}

function OverviewStatsCard({ data }: { data: DashboardData }) {
    const summary = getDashboardUsageSummary(data);
    const progressStyle = { width: `${summary.progressPercent}%` };

    return (
        <section className="rounded-xl bg-[#151515] p-7 sm:p-8">
            <div className="grid gap-8 lg:grid-cols-3">
                <div>
                    <p className="text-2xl font-bold tracking-[-0.04em] text-white sm:text-3xl">{formatCompactNumber(summary.tokensUsed)}</p>
                    <p className="mt-2 text-sm font-medium text-[#525252]">Tokens used</p>
                    <p className="mt-2 text-sm leading-6 text-[#C8C8C8]">Included Input and Output tokens</p>
                </div>
                <div>
                    <p className="text-2xl font-bold tracking-[-0.04em] text-white sm:text-3xl">{formatNumber(summary.requestsMade)}</p>
                    <p className="mt-2 text-sm font-medium text-[#525252]">Requests made</p>
                    <p className="mt-2 text-sm leading-6 text-[#CCCCCC]">Including API &amp; tool calls</p>
                </div>
                <div>
                    <p className="text-2xl font-bold tracking-[-0.04em] text-white sm:text-3xl">
                        {formatMoney(summary.usedCostCents, summary.currency)} <span className="text-lg text-[#555555] sm:text-xl">/ {formatMoney(summary.budgetCents, summary.currency)}</span>
                    </p>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#232323]">
                        <div className="h-full rounded-full bg-white" style={progressStyle} />
                    </div>
                    <p className="mt-4 text-sm leading-6 text-[#C8C8C8]">Total spending for the included plan</p>
                </div>
            </div>
        </section>
    );
}

function TeamShippingCard({ onInviteMembers }: { onInviteMembers: () => void }) {
    return (
        <section className="rounded-xl bg-[#151515] p-6">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-xl font-bold tracking-[-0.035em] text-white">Your team, shipping with Nap</h2>
                    <p className="mt-2 text-sm leading-6 text-[#525252]">Invite member to collaborate and build together.</p>
                </div>
                <button
                    type="button"
                    onClick={onInviteMembers}
                    className="inline-flex w-fit items-center justify-center gap-2 rounded-full bg-[#1C1C1C] px-5 py-2 text-sm font-medium text-[#919191] transition hover:bg-[#232323] hover:text-white"
                >
                    <UiIcon name="team" className="h-3.5 w-3.5" />
                    Invite members
                </button>
            </div>
        </section>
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
        requests: item.actions,
        date: item.label,
    }));
    const maxTokens = Math.max(1, ...days.map((item) => item.tokens));
    const maxRequests = Math.max(1, ...days.map((item) => item.requests));
    const points = days.map((item, index) => {
        const x = paddingX + (index * (width - paddingX * 2)) / Math.max(days.length - 1, 1);
        const tokenY = paddingTop + (1 - item.tokens / maxTokens) * innerHeight;
        const requestY = paddingTop + (1 - item.requests / maxRequests) * innerHeight;

        return { ...item, x, tokenY, requestY };
    });
    const tokenPolyline = points.map((point) => `${point.x},${point.tokenY}`).join(" ");
    const requestPolyline = points.map((point) => `${point.x},${point.requestY}`).join(" ");
    const hoveredPoint = hoveredIndex === null ? null : points[hoveredIndex];

    return (
        <section className="relative overflow-hidden rounded-xl bg-[#151515] p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h2 className="text-xl font-bold tracking-[-0.035em] text-white">Usage</h2>
                    <p className="mt-2 max-w-xl text-sm leading-6 text-[#C8C8C8]">Track of tokens consumed and requests made</p>
                </div>
                <div className="flex flex-wrap items-center gap-5 text-sm">
                    <span className="inline-flex items-center gap-2 text-white">
                        <span className="h-2.5 w-2.5 rounded-full bg-white" />
                        tokens used
                    </span>
                    <span className="inline-flex items-center gap-2 text-[#C8C8C8]">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#474747]" />
                        requests made
                    </span>
                </div>
            </div>

            <div className="relative mt-8">
                {hoveredPoint ? (
                    <div
                        className="pointer-events-none absolute z-20 min-w-44 rounded-lg bg-black px-3 py-2 text-xs text-white shadow-[0_18px_60px_rgba(0,0,0,0.55)]"
                        style={{
                            left: `${(hoveredPoint.x / width) * 100}%`,
                            top: `${Math.min(hoveredPoint.tokenY, hoveredPoint.requestY) - 64}px`,
                            transform: "translateX(-50%)",
                        }}
                    >
                        <p className="font-medium">{hoveredPoint.date}</p>
                        <p className="mt-1 text-[#C7C7C7]">{formatCompactNumber(hoveredPoint.tokens)} tokens used</p>
                        <p className="mt-0.5 text-[#CCCCCC]">{formatNumber(hoveredPoint.requests)} requests made</p>
                    </div>
                ) : null}

                <svg
                    viewBox={`0 0 ${width} ${height}`}
                    className="h-[260px] w-full overflow-visible"
                    role="img"
                    aria-label="Seven day usage graph for tokens used and requests made"
                    onMouseLeave={() => setHoveredIndex(null)}
                >
                    <polyline points={tokenPolyline} fill="none" stroke="#FFFFFF" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                    <polyline points={requestPolyline} fill="none" stroke="#474747" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                    {points.map((point, index) => (
                        <g key={point.key}>
                            <line x1={point.x} x2={point.x} y1={paddingTop} y2={height - paddingBottom + 8} stroke="transparent" strokeWidth="34" onMouseEnter={() => setHoveredIndex(index)} />
                            <circle cx={point.x} cy={point.tokenY} r={hoveredIndex === index ? 6.5 : 5} fill="#FFFFFF" stroke="#151515" strokeWidth="2" />
                            <circle cx={point.x} cy={point.requestY} r={hoveredIndex === index ? 5.5 : 4} fill="#474747" stroke="#151515" strokeWidth="2" />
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

function UsageEmptyCard() {
    return (
        <section className="rounded-xl bg-[#151515] p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h2 className="text-xl font-bold tracking-[-0.035em] text-white">Usage</h2>
                    <p className="mt-2 max-w-xl text-sm leading-6 text-[#747474]">
                        No Nap usage has been recorded for this plan yet.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-5 text-sm">
                    <span className="inline-flex items-center gap-2 text-[#747474]">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#474747]" />
                        waiting for first request
                    </span>
                </div>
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

function UsageTab({ data, user, usageEventsLoading, onExport }: { data: DashboardData; user: DashboardUser | null; usageEventsLoading: boolean; onExport: () => void }) {
    if (!hasDashboardAccess(data)) {
        return (
            <div className="mt-6">
                <DashboardEmptyState
                    title="Nap access is not active"
                    description="Usage data appears after access is granted and the CLI records requests."
                />
            </div>
        );
    }

    return (
        <div className="mt-6 space-y-6">
            <OverviewStatsCard data={data} />
            <UsageDetailsTable events={data.usageEvents} user={user} loading={usageEventsLoading} onExport={onExport} />
        </div>
    );
}

function UsageDetailsTable({ events, user, loading, onExport }: { events: UsageEvent[]; user: DashboardUser | null; loading: boolean; onExport: () => void }) {
    const rows = events.map((event) => ({
        id: event.id,
        date: new Intl.DateTimeFormat("en", {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit",
        }).format(new Date(event.created_at)),
        model: formatModelDisplayName(event.public_model_slug || event.model_name || "Nap hosted model"),
        user: user?.name || user?.email || "You",
        tokens: Number(event.exact_total_tokens || event.billable_tokens || 0),
        requests: 1,
        costCents: Number(event.billable_cost_cents ?? event.cost_cents ?? 0),
    }));

    return (
        <section className="rounded-xl bg-[#151515] p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h2 className="text-xl font-bold tracking-[-0.035em] text-white">Usage</h2>
                    <p className="mt-2 text-sm leading-6 text-[#525252]">Track tokens, requests, model usage, and plan cost.</p>
                </div>
                <button
                    type="button"
                    onClick={onExport}
                    className="inline-flex w-fit items-center justify-center gap-2 rounded-full bg-[#1C1C1C] px-5 py-2 text-sm font-medium text-[#919191] transition hover:bg-[#232323] hover:text-white"
                >
                    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                        <path d="M10 3v9" />
                        <path d="m6.5 8.5 3.5 3.5 3.5-3.5" />
                        <path d="M4 16.5h12" />
                    </svg>
                    Export data
                </button>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                {["Date to date", "Sort by users"].map((label) => (
                    <button
                        key={label}
                        type="button"
                        className="inline-flex w-fit items-center justify-center gap-2 rounded-full bg-[#1C1C1C] px-4 py-2 text-sm font-medium text-[#919191] transition hover:bg-[#232323] hover:text-white"
                    >
                        {label}
                        <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                            <path d="m5 8 5 5 5-5" />
                        </svg>
                    </button>
                ))}
            </div>

            <div className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                    <thead>
                        <tr className="text-[#525252]">
                            {["Date", "Model", "User", "Token", "Requests", "Cost"].map((heading) => (
                                <th key={heading} className="py-3 pr-5 font-medium">
                                    {heading}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row) => (
                            <tr key={row.id} className="border-t border-white/[0.06] text-[#C8C8C8]">
                                <td className="py-4 pr-5 text-[#919191]">{row.date}</td>
                                <td className="py-4 pr-5 text-white">{row.model}</td>
                                <td className="py-4 pr-5">{row.user}</td>
                                <td className="py-4 pr-5">{formatCompactNumber(row.tokens)}</td>
                                <td className="py-4 pr-5">{formatNumber(row.requests)}</td>
                                <td className="py-4 pr-5 text-white">{formatMoney(row.costCents)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {loading ? (
                    <p className="border-t border-white/[0.06] py-6 text-sm text-[#8a8a8a]">
                        Loading detailed usage events...
                    </p>
                ) : rows.length === 0 ? (
                    <p className="border-t border-white/[0.06] py-6 text-sm text-[#8a8a8a]">
                        No hosted Nap usage has been recorded for this account yet.
                    </p>
                ) : null}
            </div>
        </section>
    );
}

function BillingOverviewTab({ data, onExport, onInvoice }: { data: DashboardData; onExport: () => void; onInvoice: (id: string) => void }) {
    const summary = getDashboardUsageSummary(data);
    const planSeats = Math.max(1, data.entitlement?.seats || data.organizations[0]?.seat_count || 1);
    const currentPlanName = summary.planName;
    const nextPlanName = "Pro";
    const nextPlanPrice = getPublicPlanPricing("pro")?.monthlyLabel || "$20";
    const periodRows = data.invoices.map((invoice) => ({
        id: invoice.id,
        date: formatLongDate(invoice.issued_at),
        plan: currentPlanName,
        status: invoice.status,
        seats: invoice.seats || planSeats,
        pricing: invoice.amount_cents > 0 ? formatMoney(invoice.amount_cents, invoice.currency) : "Included",
        amount: formatMoney(invoice.amount_cents, invoice.currency),
        invoice: invoice.invoice_number || invoice.id,
    }));

    if (!hasDashboardAccess(data)) {
        return (
            <div className="mt-6">
                <DashboardEmptyState
                    title="No active Nap access"
                    description="Billing and plan usage will appear after access is granted."
                />
            </div>
        );
    }

    return (
        <div className="mt-6 grid gap-6 lg:grid-cols-5">
            <section className="rounded-xl bg-[#151515] p-6 lg:col-span-2">
                <p className="text-sm font-medium text-[#525252]">Current plan</p>
                <div className="mt-5">
                    <h2 className="text-2xl font-bold tracking-[-0.04em] text-white">{currentPlanName}</h2>
                    <p className="mt-3 text-2xl font-bold tracking-[-0.04em] text-white">
                        {formatMoney(summary.budgetCents, summary.currency)}
                        <span className="ml-1 text-sm tracking-normal text-[#555555]">included usage</span>
                    </p>
                    <p className="mt-2 text-sm text-[#525252]">{formatNumber(planSeats)} {planSeats === 1 ? "seat" : "seats"}</p>
                </div>

                <div className="mt-8">
                    <p className="text-2xl font-bold tracking-[-0.04em] text-white">
                        {formatMoney(summary.usedCostCents, summary.currency)} <span className="text-lg text-[#555555]">/ {formatMoney(summary.budgetCents, summary.currency)}</span>
                    </p>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#232323]">
                        <div className="h-full rounded-full bg-white" style={{ width: `${summary.progressPercent}%` }} />
                    </div>
                    <p className="mt-4 text-sm leading-6 text-[#C8C8C8]">Total spending for the included plan</p>
                </div>

                <div className="mt-10">
                    <p className="text-sm font-medium text-[#525252]">Expires</p>
                    <p className="mt-2 text-xl font-bold tracking-[-0.035em] text-white">{formatLongDate(summary.periodEnd)}</p>
                </div>
            </section>

            <section className="flex flex-col rounded-xl bg-[#151515] p-6 lg:col-span-3">
                <p className="text-sm font-medium text-[#525252]">Next plan</p>
                <div className="mt-5">
                    <h2 className="text-2xl font-bold tracking-[-0.04em] text-white">{nextPlanName}</h2>
                    <p className="mt-3 text-2xl font-bold tracking-[-0.04em] text-white">
                        {nextPlanPrice}
                        <span className="ml-1 text-sm tracking-normal text-[#555555]">/ user / month</span>
                    </p>
                </div>

                <ul className="mt-8 grid gap-3 text-sm leading-6 text-[#C8C8C8] sm:grid-cols-2">
                    {[
                        "Priority model access",
                        "Advanced anti-slop reviews",
                        "Worktree-friendly workflows",
                        "Priority support",
                    ].map((feature) => (
                        <li key={feature} className="flex items-start gap-2">
                            <span className="mt-1 text-[#8a8a8a]">
                                <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                                    <path d="M8.2 14.3 3.9 10l1.3-1.3 3 3 6.6-6.6L16.1 6z" />
                                </svg>
                            </span>
                            <span>{feature}</span>
                        </li>
                    ))}
                </ul>

                <div className="mt-auto pt-8">
                    <Link href="/enterprise?plan=pro" className="inline-flex w-fit items-center justify-center rounded-full bg-[#1C1C1C] px-5 py-2 text-sm font-medium text-[#919191] transition hover:bg-[#232323] hover:text-white">
                        Upgrade to Pro
                    </Link>
                </div>
            </section>

            <section className="rounded-xl bg-[#151515] p-6 lg:col-span-5">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <h2 className="text-xl font-bold tracking-[-0.035em] text-white">Billing</h2>
                        <p className="mt-2 text-sm leading-6 text-[#525252]">Track of your billings and invoices</p>
                    </div>
                    <button
                        type="button"
                        onClick={onExport}
                        className="inline-flex w-fit items-center justify-center gap-2 rounded-full bg-[#1C1C1C] px-5 py-2 text-sm font-medium text-[#919191] transition hover:bg-[#232323] hover:text-white"
                    >
                        <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                            <path d="M10 3v9" />
                            <path d="m6.5 8.5 3.5 3.5 3.5-3.5" />
                            <path d="M4 16.5h12" />
                        </svg>
                        Export data
                    </button>
                </div>

                <div className="mt-6 overflow-x-auto">
                    <table className="w-full min-w-[840px] border-collapse text-left text-sm">
                        <thead>
                            <tr className="text-[#525252]">
                                {["Date", "Plan", "Status", "Seats", "Pricing", "Amount", "Invoice"].map((heading) => (
                                    <th key={heading} className="py-3 pr-5 font-medium">
                                        {heading}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {periodRows.map((row) => (
                                <tr key={row.id} className="border-t border-white/[0.06] text-[#C8C8C8]">
                                    <td className="py-4 pr-5 text-[#919191]">{row.date}</td>
                                    <td className="py-4 pr-5 text-white">{row.plan}</td>
                                    <td className="py-4 pr-5">
                                        <span className="rounded-full bg-[#1C1C1C] px-2.5 py-1 text-xs text-[#919191]">{row.status}</span>
                                    </td>
                                    <td className="py-4 pr-5">{formatNumber(row.seats)}</td>
                                    <td className="py-4 pr-5">{row.pricing}</td>
                                    <td className="py-4 pr-5 text-white">{row.amount}</td>
                                    <td className="py-4 pr-5">
                                        <button
                                            type="button"
                                            onClick={() => onInvoice(row.id)}
                                            className="grid h-8 w-8 place-items-center rounded-full bg-[#1C1C1C] text-[#919191] transition hover:bg-[#232323] hover:text-white"
                                            aria-label={`Download ${row.invoice}`}
                                        >
                                            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                                                <path d="M10 3v9" />
                                                <path d="m6.5 8.5 3.5 3.5 3.5-3.5" />
                                                <path d="M4 16.5h12" />
                                            </svg>
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {periodRows.length === 0 ? (
                        <p className="border-t border-white/[0.06] py-6 text-sm text-[#8a8a8a]">
                            No billing periods have been recorded for this account yet.
                        </p>
                    ) : null}
                </div>
            </section>
        </div>
    );
}

function SettingsTab({
    user,
    account: _account,
    subscription: _subscription,
    plans: _plans,
    payments: _payments,
    currentPlan,
    onUpdateName,
    onUpdateProfilePicture,
    onSignOut,
    onDeleteAccount,
}: {
    user: DashboardUser | null;
    account: IndividualAccount | null;
    subscription: SubscriptionSummary | null;
    plans: Plan[];
    payments: Payment[];
    currentPlan: string;
    onUpdateName: (name: string) => Promise<{ ok: boolean; error?: string }>;
    onUpdateProfilePicture: (file: File) => Promise<{ ok: boolean; error?: string; avatarUrl?: string }>;
    onSignOut: () => Promise<void>;
    onDeleteAccount: (confirmationName: string) => Promise<{ ok: boolean; error?: string }>;
}) {
    const [dataSharingEnabled, setDataSharingEnabled] = useState(false);
    const [flexibleUsageEnabled, setFlexibleUsageEnabled] = useState(false);
    const [dashboardAccessEnabled, setDashboardAccessEnabled] = useState(false);
    const [experimentalFeaturesEnabled, setExperimentalFeaturesEnabled] = useState(false);
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [deleteStep, setDeleteStep] = useState<"intent" | "warning" | "verify">("intent");
    const [deleteConfirmation, setDeleteConfirmation] = useState("");
    const [deleteMessage, setDeleteMessage] = useState("");
    const [deletingAccount, setDeletingAccount] = useState(false);
    const verificationName = (user?.name?.trim() || user?.email?.split("@")[0] || "NAP").toUpperCase();
    const canConfirmDelete = deleteConfirmation.trim() === verificationName;

    const closeDeleteModal = () => {
        if (deletingAccount) return;
        setDeleteModalOpen(false);
        setDeleteStep("intent");
        setDeleteConfirmation("");
    };

    const confirmDeleteAccount = async () => {
        if (!canConfirmDelete || deletingAccount) return;

        setDeletingAccount(true);
        setDeleteMessage("");

        const result = await onDeleteAccount(deleteConfirmation.trim());

        if (!result.ok) {
            setDeletingAccount(false);
            setDeleteMessage(result.error || "Could not delete account.");
            return;
        }
    };

    return (
        <>
            <div className="mt-6 space-y-3">
                <SettingsProfileSection
                    user={user}
                    currentPlan={currentPlan}
                    onUpdateName={onUpdateName}
                    onUpdateProfilePicture={onUpdateProfilePicture}
                />
                <SettingsToggleSection
                    title="Data sharing"
                    description="Share your data with Nap for more personalised experience."
                    enabled={dataSharingEnabled}
                    onChange={setDataSharingEnabled}
                />
                <SettingsToggleSection
                    title="Flexible usage"
                    description="Enables power users to consume more tokens if required"
                    enabled={flexibleUsageEnabled}
                    onChange={setFlexibleUsageEnabled}
                />
                <SettingsToggleSection
                    title="Dashboard access"
                    description="Enable members to access dashboard content"
                    enabled={dashboardAccessEnabled}
                    onChange={setDashboardAccessEnabled}
                />
                <SettingsToggleSection
                    title="Experimental features"
                    description="Enable experimental features for members to use"
                    enabled={experimentalFeaturesEnabled}
                    onChange={setExperimentalFeaturesEnabled}
                />
                <div className="flex flex-col gap-3 pt-3 sm:flex-row">
                    <button
                        type="button"
                        onClick={() => {
                            setDeleteMessage("");
                            setDeleteStep("intent");
                            setDeleteModalOpen(true);
                        }}
                        className="inline-flex items-center justify-center rounded-full border border-[#A24B4B] bg-[#5B2828]/20 px-5 py-2 text-sm font-medium text-[#ffb0b0] transition hover:bg-[#5B2828]/30"
                    >
                        Delete
                    </button>
                    <button
                        type="button"
                        onClick={onSignOut}
                        className="inline-flex items-center justify-center rounded-full border border-[#343434] bg-[#151515] px-5 py-2 text-sm font-medium text-[#919191] transition hover:bg-[#1C1C1C] hover:text-white"
                    >
                        Logout
                    </button>
                </div>
                {deleteMessage ? (
                    <p className="rounded-xl bg-[#151515] px-4 py-3 text-sm text-[#919191]">{deleteMessage}</p>
                ) : null}
            </div>

            {deleteModalOpen ? (
                <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 px-5 backdrop-blur-sm">
                    <div className="w-full max-w-md rounded-2xl bg-[#101010] p-6 shadow-[0_30px_120px_rgba(0,0,0,0.75)] ring-1 ring-[#343434]">
                        <div className="flex items-start justify-between gap-5">
                            <div>
                                <h2 className="text-2xl font-bold tracking-[-0.04em] text-white">
                                    {deleteStep === "intent" ? "Delete Account?" : deleteStep === "warning" ? "This will permanently delete your data" : "Type your profile name"}
                                </h2>
                                {deleteStep !== "verify" ? (
                                    <p className="mt-3 text-sm leading-6 text-[#919191]">
                                        {deleteStep === "intent"
                                            ? "Are you sure to delete?"
                                            : "Your profile, CLI sessions, usage, and owned organisations will be removed."}
                                    </p>
                                ) : null}
                            </div>
                            <button
                                type="button"
                                onClick={closeDeleteModal}
                                disabled={deletingAccount}
                                className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#777] transition hover:text-white"
                                aria-label="Close delete account confirmation"
                            >
                                <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                                    <path d="m5 5 10 10" />
                                    <path d="m15 5-10 10" />
                                </svg>
                            </button>
                        </div>

                        {deleteStep === "warning" ? (
                            <div className="mt-6 space-y-4">
                                <div className="flex items-start gap-3 rounded-xl border border-[#F5C451] bg-[#5B4518]/20 px-4 py-4">
                                    <svg viewBox="0 0 20 20" className="mt-0.5 h-5 w-5 shrink-0 text-[#F5C451]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <path d="M10 3 18 17H2L10 3Z" />
                                        <path d="M10 8v4" />
                                        <path d="M10 15h.01" />
                                    </svg>
                                    <p className="text-sm leading-6 text-[#F5C451]">Permanent. Cannot be undone from Nap.</p>
                                </div>
                            </div>
                        ) : null}

                        {deleteStep === "verify" ? (
                            <label className="mt-5 block">
                                <span className="text-sm leading-6 text-[#d7d7d7]">
                                    To confirm, type <span className="font-semibold text-white">{verificationName}</span> in the box below
                                </span>
                                <input
                                    value={deleteConfirmation}
                                    onChange={(event) => setDeleteConfirmation(event.target.value)}
                                    className="mt-3 w-full rounded-xl bg-[#151515] px-3 py-2.5 text-sm uppercase tracking-[0.02em] text-white outline-none transition placeholder:text-[#525252] focus:bg-[#1A1A1A]"
                                    placeholder={verificationName}
                                    autoFocus
                                />
                            </label>
                        ) : null}

                        {deleteMessage ? (
                            <p className="mt-4 rounded-xl bg-[#151515] px-4 py-3 text-sm text-[#ffb0b0]">{deleteMessage}</p>
                        ) : null}

                        <div className="mt-5 flex justify-center">
                            {deleteStep === "intent" ? (
                                <button
                                    type="button"
                                    onClick={() => setDeleteStep("warning")}
                                    className="inline-flex w-full max-w-sm items-center justify-center rounded-full border border-[#A24B4B] bg-[#5B2828]/30 px-6 py-3 text-sm font-medium text-[#ffb0b0] transition hover:bg-[#5B2828]/40"
                                >
                                    I want to delete this account
                                </button>
                            ) : null}
                            {deleteStep === "warning" ? (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setDeleteMessage("");
                                        setDeleteStep("verify");
                                    }}
                                    className="inline-flex w-full max-w-sm items-center justify-center rounded-full border border-[#A24B4B] bg-[#5B2828]/30 px-6 py-3 text-sm font-medium text-[#ffb0b0] transition hover:bg-[#5B2828]/40"
                                >
                                    I have read and wish to continue
                                </button>
                            ) : null}
                            {deleteStep === "verify" ? (
                                <button
                                    type="button"
                                    disabled={!canConfirmDelete || deletingAccount}
                                    onClick={confirmDeleteAccount}
                                    className="inline-flex w-full max-w-sm items-center justify-center rounded-full border border-[#A24B4B] bg-[#5B2828]/30 px-6 py-2.5 text-sm font-medium text-[#ffb0b0] transition hover:bg-[#5B2828]/40 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    {deletingAccount ? "Deleting..." : "Delete Forever"}
                                </button>
                            ) : null}
                        </div>
                    </div>
                </div>
            ) : null}
        </>
    );
}

function SettingsProfileSection({
    user,
    currentPlan,
    onUpdateName,
    onUpdateProfilePicture,
}: {
    user: DashboardUser | null;
    currentPlan: string;
    onUpdateName: (name: string) => Promise<{ ok: boolean; error?: string }>;
    onUpdateProfilePicture: (file: File) => Promise<{ ok: boolean; error?: string; avatarUrl?: string }>;
}) {
    const [nameDraft, setNameDraft] = useState(user?.name || "");
    const [editingName, setEditingName] = useState(false);
    const [message, setMessage] = useState("");
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const planLabel = getPlanLabel(currentPlan);

    useEffect(() => {
        setNameDraft(user?.name || "");
        setEditingName(false);
        setMessage("");
    }, [user?.name]);

    const saveName = async () => {
        setSaving(true);
        setMessage("");

        const result = await onUpdateName(nameDraft);
        setSaving(false);

        if (!result.ok) {
            setMessage(result.error || "Could not update your profile.");
            return;
        }

        setMessage("Profile updated.");
        setEditingName(false);
    };

    const uploadProfilePicture = async (file?: File) => {
        if (!file) return;

        setUploading(true);
        setMessage("");

        const result = await onUpdateProfilePicture(file);
        setUploading(false);

        if (!result.ok) {
            setMessage(result.error || "Could not update your profile picture.");
            return;
        }

        setMessage("Profile picture updated.");
    };

    return (
        <section className="rounded-xl bg-[#151515] p-5">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex min-w-0 items-center gap-4 px-2 py-2">
                    <div className="relative h-14 w-14 shrink-0">
                        {user?.avatarUrl ? (
                            <img src={user.avatarUrl} alt="Profile" className="h-14 w-14 rounded-full object-cover" />
                        ) : (
                            <span className="grid h-14 w-14 place-items-center rounded-full bg-white text-base font-semibold uppercase text-black">
                                {user?.name?.slice(0, 1) || "N"}
                            </span>
                        )}
                        <label className="absolute -bottom-0.5 -right-0.5 grid h-6 w-6 cursor-pointer place-items-center rounded-full bg-[#1C1C1C] text-[#d7d7d7] ring-2 ring-[#151515] transition hover:bg-white hover:text-black" aria-label="Edit profile picture">
                            <input
                                type="file"
                                accept="image/*"
                                className="sr-only"
                                onChange={(event) => {
                                    const file = event.target.files?.[0];
                                    void uploadProfilePicture(file);
                                    event.target.value = "";
                                }}
                            />
                            {uploading ? (
                                <span className="h-2 w-2 animate-pulse rounded-full bg-current" />
                            ) : (
                                <svg viewBox="0 0 20 20" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <path d="m12.8 4.2 3 3L7.6 15.4H4.6v-3Z" />
                                    <path d="m11.6 5.4 3 3" />
                                </svg>
                            )}
                        </label>
                    </div>
                    <div className="min-w-0">
                        <button
                            type="button"
                            onClick={() => {
                                setNameDraft(user?.name || "");
                                setEditingName(true);
                                setMessage("");
                            }}
                            className="group/name flex max-w-full items-center gap-2 text-left"
                            aria-expanded={editingName}
                        >
                            <span className="min-w-0">
                                <span className="block truncate text-lg font-bold tracking-[-0.02em] text-white">{user?.name || "No name set"}</span>
                            </span>
                            <span className="grid h-7 w-7 shrink-0 place-items-center text-[#919191] transition group-hover/name:text-white">
                                <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <path d="m12.8 4.2 3 3L7.6 15.4H4.6v-3Z" />
                                    <path d="m11.6 5.4 3 3" />
                                </svg>
                            </span>
                        </button>
                        <p className="truncate text-sm text-[#919191]">{user?.email || "No email connected"}</p>
                        <p className="mt-1 text-xs text-[#525252]">{planLabel} plan</p>
                    </div>
                </div>
            </div>

            {editingName ? (
                <div className="mt-5 rounded-xl bg-[#181818] p-4">
                    <p className="text-sm font-medium text-[#919191]">Editing Profile Name</p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center">
                        <input
                            type="text"
                            value={nameDraft}
                            onChange={(event) => setNameDraft(event.target.value)}
                            className="w-full rounded-lg bg-[#101010] px-3 py-2 text-sm text-white outline-none transition placeholder:text-[#555] focus:bg-[#1E1E1E]"
                            placeholder="Your name"
                        />
                        <button
                            type="button"
                            onClick={() => {
                                setNameDraft(user?.name || "");
                                setEditingName(false);
                                setMessage("");
                            }}
                            className="inline-flex items-center justify-center rounded-full bg-[#1C1C1C] px-4 py-2 text-sm font-medium text-[#919191] transition hover:bg-[#232323] hover:text-white"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={saveName}
                            disabled={saving}
                            className="inline-flex items-center justify-center rounded-full bg-white px-4 py-2 text-sm font-semibold text-black transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {saving ? "Saving..." : "Save"}
                        </button>
                    </div>
                </div>
            ) : null}

            {message ? (
                <p className="mt-3 rounded-lg bg-[#1C1C1C] px-3 py-2 text-sm text-[#b8b8b8]">{message}</p>
            ) : null}
        </section>
    );
}

function SettingsToggleSection({
    title,
    description,
    enabled,
    onChange,
}: {
    title: string;
    description: string;
    enabled: boolean;
    onChange: (enabled: boolean) => void;
}) {
    return (
        <section className="rounded-xl bg-[#151515] p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-base font-bold tracking-[-0.02em] text-white">{title}</h2>
                    <p className="mt-1 text-sm leading-5 text-[#525252]">{description}</p>
                </div>
                <button
                    type="button"
                    onClick={() => onChange(!enabled)}
                    className={`relative h-7 w-12 shrink-0 rounded-full p-1 transition-colors duration-300 ${
                        enabled ? "bg-white" : "bg-[#2b2b2b]"
                    }`}
                    aria-label={`${enabled ? "Disable" : "Enable"} ${title}`}
                    aria-pressed={enabled}
                >
                    <span
                        className={`block h-5 w-5 rounded-full shadow-sm transition-transform duration-300 ease-out ${
                            enabled ? "translate-x-5 bg-black" : "translate-x-0 bg-white"
                        }`}
                    />
                </button>
            </div>
        </section>
    );
}

function OrganisationTab({
    data,
    onCreateOrganisation,
    onLoadMembers,
}: {
    data: DashboardData;
    onCreateOrganisation: (name: string) => Promise<{ ok: boolean; error?: string; organization?: Organization }>;
    onLoadMembers: (organizationId: string) => Promise<{ ok: boolean; error?: string; members: OrganizationMember[] }>;
}) {
    const [openMemberMenu, setOpenMemberMenu] = useState<string | null>(null);
    const [members, setMembers] = useState<OrganizationMember[]>([]);
    const [loadingMembers, setLoadingMembers] = useState(false);
    const [message, setMessage] = useState("");
    const [organizationName, setOrganizationName] = useState("");
    const organization = data.organizations[0] || null;

    useEffect(() => {
        let cancelled = false;

        const loadMembers = async () => {
            if (!organization) {
                setMembers([]);
                return;
            }

            setLoadingMembers(true);
            setMessage("");
            const result = await onLoadMembers(organization.id);

            if (cancelled) return;

            setLoadingMembers(false);
            if (!result.ok) {
                setMembers([]);
                setMessage(result.error || "Could not load organisation members.");
                return;
            }

            setMembers(result.members);
        };

        void loadMembers();

        return () => {
            cancelled = true;
        };
    }, [onLoadMembers, organization]);

    const submitCreateOrganisation = async () => {
        const result = await onCreateOrganisation(organizationName);
        if (!result.ok) {
            setMessage(result.error || "Could not create organisation.");
            return;
        }

        setOrganizationName("");
        setMessage("");
    };

    if (!organization) {
        return (
            <div className="mt-6">
                <DashboardEmptyState
                    title="Your organisation, with Nap."
                    description={hasDashboardAccess(data) ? "Create an organisation to invite members and share plan usage." : "Organisation tools appear after Nap access is granted."}
                />
                {hasDashboardAccess(data) ? (
                    <section className="mt-6 rounded-xl bg-[#151515] p-6">
                        <p className="max-w-xl text-sm leading-6 text-[#747474]">
                            Organisation workspaces are handled through Enterprise while team access is being prepared.
                        </p>
                        <Link
                            href="/enterprise"
                            className="mt-4 inline-flex w-fit items-center justify-center rounded-full bg-white px-5 py-2 text-sm font-semibold text-black transition hover:bg-white/90"
                        >
                            Create organisation
                        </Link>
                    </section>
                ) : null}
            </div>
        );
    }

    return (
        <div className="mt-6 space-y-6">
            <TeamShippingCard onInviteMembers={() => setMessage("Invite members from the organisation detail page.")} />
            <section>
                <div>
                    <h2 className="text-xl font-bold tracking-[-0.035em] text-white">Team</h2>
                    <p className="mt-2 text-sm leading-6 text-[#525252]">Members of {organization.name}.</p>
                </div>
                {message ? <p className="mt-4 rounded-xl bg-[#101010] p-4 text-sm text-[#d7d7d7]">{message}</p> : null}
                <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {members.map((member) => (
                        <MemberCard
                            key={member.id}
                            member={member}
                            menuOpen={openMemberMenu === member.id}
                            onToggleMenu={() => setOpenMemberMenu((current) => current === member.id ? null : member.id)}
                        />
                    ))}
                    {!loadingMembers && members.length === 0 ? (
                        <p className="rounded-xl bg-[#151515] p-5 text-sm text-[#747474] md:col-span-2 xl:col-span-3">
                            No organisation members have been added yet.
                        </p>
                    ) : null}
                    {loadingMembers ? (
                        <p className="rounded-xl bg-[#151515] p-5 text-sm text-[#747474] md:col-span-2 xl:col-span-3">
                            Loading members...
                        </p>
                    ) : null}
                </div>
            </section>
            <section>
                <div>
                    <h2 className="text-xl font-bold tracking-[-0.035em] text-white">Invite Pending</h2>
                    <p className="mt-2 text-sm leading-6 text-[#525252]">Pending invites appear on the organisation detail page.</p>
                </div>
                <p className="mt-5 rounded-xl bg-[#151515] p-5 text-sm text-[#747474]">
                    No pending invitations were loaded for this overview.
                </p>
            </section>
        </div>
    );
}

function MemberCard({
    member,
    menuOpen,
    onToggleMenu,
    pending = false,
}: {
    member: OrganizationMember;
    menuOpen: boolean;
    onToggleMenu: () => void;
    pending?: boolean;
}) {
    const initials = member.name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part.slice(0, 1).toUpperCase())
        .join("") || "N";

    return (
        <div className="relative rounded-xl bg-[#151515] p-5">
            <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#1C1C1C] text-xs font-bold text-[#919191]">
                        {initials}
                    </span>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-white">{member.name}</p>
                        <p className="mt-1 text-xs text-[#525252]">{pending ? "Pending" : formatStatus(member.role)}</p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={onToggleMenu}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[#919191] transition hover:text-white"
                    aria-label={`Manage ${member.name}`}
                    aria-expanded={menuOpen}
                >
                    <span className="flex flex-col gap-1">
                        <span className="h-px w-4 bg-current" />
                        <span className="h-px w-4 bg-current" />
                    </span>
                </button>
            </div>
            {menuOpen ? (
                <div className="absolute right-5 top-14 z-20 w-44 rounded-xl bg-[#101010] p-2 shadow-[0_20px_70px_rgba(0,0,0,0.65)]">
                    {["Manage role", pending ? "Resend invite" : "View usage", pending ? "Cancel invite" : "Remove member"].map((item) => (
                        <button
                            key={item}
                            type="button"
                            className="block w-full rounded-lg px-3 py-2 text-left text-xs text-[#919191] transition hover:bg-white/[0.06] hover:text-white"
                        >
                            {item}
                        </button>
                    ))}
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
