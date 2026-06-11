"use client";

import AppleSpinner from "@/components/appleSpinner";
import { demoAuthBypassEnabled } from "@/lib/demo-auth";
import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";

type Organization = {
    id: string;
    name: string;
    slug: string | null;
    billing_email: string | null;
    money_per_seat_cents: number | null;
    seat_count: number;
    seat_limit: number | null;
    plan_slug: string | null;
    subscription_status: string | null;
    current_period_start: string | null;
    current_period_end: string | null;
    next_billing_at: string | null;
    included_tokens: number;
    purchased_tokens: number;
    used_tokens: number;
    remaining_tokens: number;
    usage_budget_cents: number;
    usage_used_cents: number;
    usage_budget_period_start: string | null;
    usage_budget_period_end: string | null;
    monthly_action_limit: number | null;
    metadata: { logoUrl?: string; workspaceType?: string } | null;
    created_at: string;
};

type OrgMember = {
    id: string;
    profileId: string;
    name: string;
    email: string;
    avatarUrl: string | null;
    role: string;
    joinedAt: string | null;
    includedTokens: number;
    purchasedTokens: number;
    usedTokens: number;
    remainingTokens: number;
    organizationActions: number;
    organizationTokens: number;
    organizationCostCents: number;
    organizationProviderCostCents: number;
    organizationInputTokens: number;
    organizationCachedInputTokens: number;
    organizationOutputTokens: number;
    organizationReasoningOutputTokens: number;
};

type SearchUser = {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
    alreadyMember: boolean;
};

type Invitation = {
    id: string;
    email: string;
    role: string;
    status: string;
    expires_at: string;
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

type ManualInvoice = {
    id: string;
    invoice_number: string | null;
    status: string;
    currency: string;
    amount_cents: number;
    seats: number | null;
    period_start: string | null;
    period_end: string | null;
    issued_at: string | null;
    due_at: string | null;
    paid_at: string | null;
    hosted_invoice_url: string | null;
    pdf_url: string | null;
    notes: string | null;
};

type ManualPayment = {
    id: string;
    invoice_id: string | null;
    status: string;
    currency: string;
    amount_cents: number;
    provider: string;
    reference: string | null;
    paid_at: string | null;
    notes: string | null;
};

type UsageItem = {
    usage_date: string;
    profile_id: string | null;
    input_tokens: number;
    output_tokens: number;
    cached_input_tokens: number;
    reasoning_output_tokens: number;
    provider_cost_cents: number;
    billable_cost_cents: number;
    billable_tokens: number;
    cost_cents: number;
    action_count: number;
    security_review_count: number;
};

type ModelUsage = {
    model: string;
    upstreamModel: string | null;
    actions: number;
    tokens: number;
    providerCostCents: number;
    billableCostCents: number;
};

type OrgDetail = {
    organization: Organization;
    accessGrant: {
        id: string;
        status: string;
        seat_limit: number | null;
        usage_budget_cents: number;
        usage_used_cents: number;
        period_start: string | null;
        period_end: string | null;
        notes: string | null;
    } | null;
    members: OrgMember[];
    usage: UsageItem[];
    modelUsage: ModelUsage[];
    payments: Payment[];
    billingPeriods: BillingPeriod[];
    manualInvoices: ManualInvoice[];
    manualPayments: ManualPayment[];
    invitations: Invitation[];
    invitationError: string | null;
};

const workspaceTabs = ["Overview", "Members", "Usage", "Credits", "Billing"] as const;
type WorkspaceTab = typeof workspaceTabs[number];
type OrganizationIconName = "back" | "overview" | "settings" | "org" | "usage" | "spending" | "billing" | "credits" | "members" | "invoices" | "arrow" | "trash";

const dashboardLinks: { label: string; href: string; icon: OrganizationIconName }[] = [
    { label: "Overview", href: "/dashboard", icon: "overview" },
    { label: "Settings", href: "/dashboard?tab=settings", icon: "settings" },
    { label: "Organisation", href: "/dashboard?tab=members", icon: "org" },
    { label: "Usage", href: "/dashboard?tab=usage", icon: "usage" },
    { label: "Spending", href: "/dashboard?tab=spending", icon: "spending" },
    { label: "Billing", href: "/dashboard?tab=billing", icon: "billing" },
    { label: "Invoices", href: "/dashboard?tab=invoices", icon: "invoices" },
];

function formatNumber(value?: number | null) {
    return new Intl.NumberFormat("en").format(Number(value || 0));
}

function formatCompactNumber(value?: number | null) {
    return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(Number(value || 0));
}

function formatMoney(cents?: number | null, currency = "USD") {
    return new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: cents && cents % 100 === 0 ? 0 : 2 }).format(Number(cents || 0) / 100);
}

function formatLongDate(value?: string | null) {
    if (!value) return "Not scheduled";
    return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
}

function formatStatus(status?: string | null) {
    if (!status) return "Not active";
    return status.split("_").map((part) => part.slice(0, 1).toUpperCase() + part.slice(1)).join(" ");
}

function formatModelDisplayName(model: string) {
    const labels: Record<string, string> = {
        "gpt-5.5": "GPT 5.5",
        "gpt-5.4": "GPT 5.4",
        "gpt-5.4-mini": "GPT 5.4 Mini",
        "gpt-5.3-codex": "GPT 5.3 Codex",
        "claude-opus-4-8": "Claude Opus 4.8",
        "claude-opus-4-7": "Claude Opus 4.8",
        "claude-sonnet-4-6": "Claude Sonnet 4.6",
        "minimax-m3": "MiniMax M3",
        "minimax-m2.7": "MiniMax M2.7",
        "MiniMax-M3": "MiniMax M3",
        "MiniMax-M2.7": "MiniMax M2.7",
    };
    if (labels[model]) return labels[model];
    return model.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function Icon({ name }: { name: OrganizationIconName }) {
    const className = "h-4 w-4 shrink-0";
    if (name === "back") return <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12.5 5 7.5 10l5 5" /><path d="M8 10h8" /></svg>;
    if (name === "overview") return <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3.5 10 10 4l6.5 6" /><path d="M5.5 9v7h9V9" /></svg>;
    if (name === "settings") return <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M10 7.4a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2Z" /><path d="m15.7 11.4 1.2.9-1.4 2.4-1.5-.6a5.4 5.4 0 0 1-1.4.8l-.2 1.6H7.6l-.2-1.6a5.4 5.4 0 0 1-1.4-.8l-1.5.6-1.4-2.4 1.2-.9a5.5 5.5 0 0 1 0-1.8l-1.2-.9 1.4-2.4 1.5.6a5.4 5.4 0 0 1 1.4-.8l.2-1.6h4.8l.2 1.6a5.4 5.4 0 0 1 1.4.8l1.5-.6 1.4 2.4-1.2.9a5.5 5.5 0 0 1 0 1.8Z" /></svg>;
    if (name === "org") return <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4.5 16V5.5h7V16" /><path d="M11.5 8h4V16" /><path d="M7 8h2" /><path d="M7 11h2" /><path d="M6.5 16h7" /></svg>;
    if (name === "usage") return <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 16V4" /><path d="M4 16h12" /><path d="M7 13V9" /><path d="M10 13V6" /><path d="M13 13V8" /></svg>;
    if (name === "spending") return <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M10 3v14" /><path d="M13.5 6.5c-.6-.7-1.7-1.1-3-1.1-1.7 0-3 .8-3 2 0 3 6.2 1.3 6.2 4.4 0 1.3-1.3 2.2-3.2 2.2-1.6 0-2.9-.6-3.5-1.5" /></svg>;
    if (name === "billing") return <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3.5" y="5" width="13" height="10" rx="2" /><path d="M3.5 8h13" /><path d="M6.5 12h4" /></svg>;
    if (name === "credits") return <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M6 7.5 10 5l4 2.5v5L10 15l-4-2.5Z" /><path d="m6 7.5 4 2.5 4-2.5" /><path d="M10 10v5" /></svg>;
    if (name === "invoices") return <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M5.5 3.5h6l3 3V16a.5.5 0 0 1-.5.5H6a.5.5 0 0 1-.5-.5Z" /><path d="M11.5 3.5V7h3" /><path d="M7.5 10.5h5" /><path d="M7.5 13h5" /></svg>;
    if (name === "arrow") return <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M7.5 4.5 13 10l-5.5 5.5" /></svg>;
    if (name === "trash") return <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4.5 6h11" /><path d="M8 6V4.5h4V6" /><path d="m6 6 .6 10h6.8L14 6" /><path d="M8.5 9v4" /><path d="M11.5 9v4" /></svg>;
    return <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M7 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" /><path d="M13.5 9a2.2 2.2 0 1 0 0-4.4A2.2 2.2 0 0 0 13.5 9Z" /><path d="M3 16c.6-2.8 2-4.2 4-4.2s3.4 1.4 4 4.2" /><path d="M11 12c2.6.2 4.1 1.5 4.7 4" /></svg>;
}

function MetricCard({ label, value, icon }: { label: string; value: string; icon: "usage" | "billing" | "credits" | "members" }) {
    return (
        <div className="rounded-xl bg-[#0b0b0b] p-4">
            <div className="flex items-center gap-2 text-[#8a8a8a]"><Icon name={icon} /><span className="text-xs">{label}</span></div>
            <p className="mt-3 text-xl font-medium text-white">{value}</p>
        </div>
    );
}

function createDemoOrgDetail(organizationId: string): OrgDetail {
    const now = new Date();
    const periodStart = new Date(now);
    periodStart.setDate(now.getDate() - 12);
    const periodEnd = new Date(now);
    periodEnd.setDate(now.getDate() + 18);
    const usage: UsageItem[] = Array.from({ length: 18 }, (_, index) => {
        const date = new Date(periodStart);
        date.setDate(periodStart.getDate() + index);
        const actions = 12 + ((index * 5) % 26);
        const billableTokens = actions * 1250;

        return {
            usage_date: date.toISOString().slice(0, 10),
            profile_id: index % 2 === 0 ? "demo-profile" : "demo-member-security",
            input_tokens: Math.round(billableTokens * 0.55),
            output_tokens: Math.round(billableTokens * 0.32),
            cached_input_tokens: Math.round(billableTokens * 0.09),
            reasoning_output_tokens: Math.round(billableTokens * 0.04),
            provider_cost_cents: Math.round(billableTokens / 1800),
            billable_cost_cents: Math.round(billableTokens / 1200),
            billable_tokens: billableTokens,
            cost_cents: Math.round(billableTokens / 1200),
            action_count: actions,
            security_review_count: Math.max(1, Math.round(actions / 8)),
        };
    });
    const totalTokens = usage.reduce((sum, item) => sum + item.billable_tokens, 0);
    const totalCost = usage.reduce((sum, item) => sum + item.billable_cost_cents, 0);

    return {
        organization: {
            id: organizationId,
            name: organizationId === "demo-organization" ? "Nap Demo Org" : "Demo Organisation",
            slug: "nap-demo-org",
            billing_email: "billing@nap-code.com",
            money_per_seat_cents: 20_000,
            seat_count: 3,
            seat_limit: 12,
            plan_slug: "pro",
            subscription_status: "active",
            current_period_start: periodStart.toISOString(),
            current_period_end: periodEnd.toISOString(),
            next_billing_at: periodEnd.toISOString(),
            included_tokens: 1_500_000,
            purchased_tokens: 0,
            used_tokens: totalTokens,
            remaining_tokens: Math.max(1_500_000 - totalTokens, 0),
            usage_budget_cents: 60_000,
            usage_used_cents: totalCost,
            usage_budget_period_start: periodStart.toISOString(),
            usage_budget_period_end: periodEnd.toISOString(),
            monthly_action_limit: 10_000,
            metadata: { logoUrl: "/enter.svg", workspaceType: "demo" },
            created_at: periodStart.toISOString(),
        },
        accessGrant: {
            id: "demo-access-grant",
            status: "active",
            seat_limit: 12,
            usage_budget_cents: 60_000,
            usage_used_cents: totalCost,
            period_start: periodStart.toISOString(),
            period_end: periodEnd.toISOString(),
            notes: "Demo access grant for dashboard iteration.",
        },
        members: [
            {
                id: "demo-member-owner",
                profileId: "demo-profile",
                name: "Nap Demo",
                email: "demo@nap-code.com",
                avatarUrl: null,
                role: "owner",
                joinedAt: periodStart.toISOString(),
                includedTokens: 1_500_000,
                purchasedTokens: 0,
                usedTokens: Math.round(totalTokens * 0.55),
                remainingTokens: Math.round(1_500_000 - totalTokens * 0.55),
                organizationActions: 286,
                organizationTokens: Math.round(totalTokens * 0.55),
                organizationCostCents: Math.round(totalCost * 0.55),
                organizationProviderCostCents: Math.round(totalCost * 0.38),
                organizationInputTokens: Math.round(totalTokens * 0.31),
                organizationCachedInputTokens: Math.round(totalTokens * 0.08),
                organizationOutputTokens: Math.round(totalTokens * 0.13),
                organizationReasoningOutputTokens: Math.round(totalTokens * 0.03),
            },
            {
                id: "demo-member-security",
                profileId: "demo-member-security",
                name: "Security Teammate",
                email: "security@nap-code.com",
                avatarUrl: null,
                role: "admin",
                joinedAt: periodStart.toISOString(),
                includedTokens: 1_500_000,
                purchasedTokens: 0,
                usedTokens: Math.round(totalTokens * 0.45),
                remainingTokens: Math.round(1_500_000 - totalTokens * 0.45),
                organizationActions: 218,
                organizationTokens: Math.round(totalTokens * 0.45),
                organizationCostCents: Math.round(totalCost * 0.45),
                organizationProviderCostCents: Math.round(totalCost * 0.31),
                organizationInputTokens: Math.round(totalTokens * 0.24),
                organizationCachedInputTokens: Math.round(totalTokens * 0.06),
                organizationOutputTokens: Math.round(totalTokens * 0.12),
                organizationReasoningOutputTokens: Math.round(totalTokens * 0.03),
            },
        ],
        usage,
        modelUsage: [
            { model: "nap-pro", upstreamModel: "frontier", actions: 312, tokens: Math.round(totalTokens * 0.64), providerCostCents: Math.round(totalCost * 0.44), billableCostCents: Math.round(totalCost * 0.64) },
            { model: "nap-security", upstreamModel: "security", actions: 192, tokens: Math.round(totalTokens * 0.36), providerCostCents: Math.round(totalCost * 0.25), billableCostCents: Math.round(totalCost * 0.36) },
        ],
        payments: [
            { id: "demo-org-payment", amount_cents: 60_000, currency: "USD", status: "captured", provider: "demo", paid_at: periodStart.toISOString(), created_at: periodStart.toISOString() },
        ],
        billingPeriods: [
            { id: "demo-org-billing", period_start: periodStart.toISOString(), period_end: periodEnd.toISOString(), amount_due_cents: 0, amount_paid_cents: 60_000, tokens_included: 1_500_000, tokens_used: totalTokens, action_count: usage.reduce((sum, item) => sum + item.action_count, 0), status: "active" },
        ],
        manualInvoices: [],
        manualPayments: [],
        invitations: [],
        invitationError: null,
    };
}

export default function OrganizationDetailPage() {
    const params = useParams<{ id: string }>();
    const router = useRouter();
    const organizationId = Array.isArray(params.id) ? params.id[0] : params.id;
    const configured = isSupabaseConfigured();
    const supabase = useMemo(() => configured ? createSupabaseBrowserClient() : null, [configured]);
    const [detail, setDetail] = useState<OrgDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");
    const [activeTab, setActiveTab] = useState<WorkspaceTab>("Overview");
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState<SearchUser[]>([]);
    const [manualEmail, setManualEmail] = useState("");
    const [selectedRole, setSelectedRole] = useState("member");
    const [searching, setSearching] = useState(false);
    const [inviting, setInviting] = useState(false);
    const [revokingProfileId, setRevokingProfileId] = useState<string | null>(null);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [deleteConfirmName, setDeleteConfirmName] = useState("");
    const [deleting, setDeleting] = useState(false);

    const getAccessToken = async () => {
        if (!supabase) return null;
        const { data } = await supabase.auth.getSession();
        return data.session?.access_token || null;
    };

    const loadDetail = async () => {
        if (demoAuthBypassEnabled) {
            setLoading(true);
            setMessage("");
            setDetail(createDemoOrgDetail(organizationId || "demo-organization"));
            setLoading(false);
            return;
        }

        if (!supabase || !organizationId) return;
        setLoading(true);
        setMessage("");
        const accessToken = await getAccessToken();
        if (!accessToken) {
            router.replace("/login");
            return;
        }

        const response = await fetch(`/api/organizations/detail?organizationId=${encodeURIComponent(organizationId)}`, {
            headers: { Authorization: `Bearer ${accessToken}` },
        });
        const result = await response.json();
        setLoading(false);

        if (!response.ok) {
            setMessage(result.error || "Could not load organisation.");
            return;
        }

        setDetail(result as OrgDetail);
        if (result.invitationError) {
            setMessage("Invitations need the full Supabase schema before pending invites can be shown.");
        }
    };

    useEffect(() => {
        if (demoAuthBypassEnabled) {
            queueMicrotask(() => {
                void loadDetail();
            });
            return;
        }

        if (!configured) {
            queueMicrotask(() => setLoading(false));
            return;
        }
        queueMicrotask(() => {
            void loadDetail();
        });
    }, [configured, organizationId]);

    useEffect(() => {
        if (!organizationId || searchQuery.trim().length < 2) {
            queueMicrotask(() => setSearchResults([]));
            return;
        }

        if (demoAuthBypassEnabled) {
            queueMicrotask(() => setSearchResults([
                {
                    id: "demo-user-infra",
                    name: "Infra Teammate",
                    email: "infra@nap-code.com",
                    avatarUrl: null,
                    alreadyMember: false,
                },
            ]));
            return;
        }

        let cancelled = false;
        const timer = window.setTimeout(async () => {
            const accessToken = await getAccessToken();
            if (!accessToken) return;
            setSearching(true);
            const response = await fetch(`/api/organizations/search-users?organizationId=${encodeURIComponent(organizationId)}&q=${encodeURIComponent(searchQuery)}`, {
                headers: { Authorization: `Bearer ${accessToken}` },
            });
            const result = await response.json();
            if (cancelled) return;
            setSearching(false);
            if (!response.ok) {
                setMessage(result.error || "Could not search users.");
                return;
            }
            setSearchResults(result.users || []);
        }, 250);

        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
    }, [organizationId, searchQuery]);

    const invitePerson = async ({ email, profileId }: { email?: string; profileId?: string }) => {
        if (demoAuthBypassEnabled) {
            const invitedEmail = email || searchResults.find((user) => user.id === profileId)?.email || "teammate@nap-code.com";
            setManualEmail("");
            setSearchQuery("");
            setSearchResults([]);
            setDetail((current) => current ? {
                ...current,
                invitations: [
                    {
                        id: `demo-invite-${Date.now()}`,
                        email: invitedEmail,
                        role: selectedRole,
                        status: "pending",
                        expires_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
                        created_at: new Date().toISOString(),
                    },
                    ...current.invitations,
                ],
            } : current);
            setMessage("Demo invitation created.");
            return;
        }

        const accessToken = await getAccessToken();
        if (!accessToken) {
            setMessage("Your login expired. Please log in again.");
            return;
        }

        setInviting(true);
        setMessage("");
        const response = await fetch("/api/organizations/invite", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({ organizationId, email, profileId, role: selectedRole }),
        });
        const result = await response.json();
        setInviting(false);

        if (!response.ok) {
            setMessage(result.error || "Could not send invitation.");
            return;
        }

        setManualEmail("");
        setSearchQuery("");
        setSearchResults([]);
        setMessage(result.emailSent ? "Invitation sent." : `Invitation created. ${result.emailMessage || "Configure email later to send automatically."}`);
        await loadDetail();
    };

    const submitManualInvite = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        invitePerson({ email: manualEmail });
    };

    const revokeMember = async (member: OrgMember) => {
        if (!organizationId || revokingProfileId) return;

        if (demoAuthBypassEnabled) {
            setDetail((current) => current ? {
                ...current,
                members: current.members.filter((item) => item.profileId !== member.profileId),
                organization: {
                    ...current.organization,
                    seat_count: Math.max(current.organization.seat_count - 1, 0),
                },
            } : current);
            setMessage("Member access revoked.");
            return;
        }

        const accessToken = await getAccessToken();
        if (!accessToken) {
            setMessage("Your login expired. Please log in again.");
            return;
        }

        setRevokingProfileId(member.profileId);
        setMessage("");
        const response = await fetch("/api/organizations/revoke-member", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({ organizationId, profileId: member.profileId }),
        });
        const result = await response.json();
        setRevokingProfileId(null);

        if (!response.ok) {
            setMessage(result.error || "Could not revoke member access.");
            return;
        }

        setMessage("Member access revoked.");
        await loadDetail();
    };

    const deleteOrganisation = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!organizationId) return;

        if (demoAuthBypassEnabled) {
            setDeleteDialogOpen(false);
            router.replace("/dashboard?tab=members");
            return;
        }

        const accessToken = await getAccessToken();
        if (!accessToken) {
            setMessage("Your login expired. Please log in again.");
            return;
        }

        setDeleting(true);
        setMessage("");
        const response = await fetch("/api/organizations/delete", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({ organizationId, confirmationName: deleteConfirmName }),
        });
        const result = await response.json();
        setDeleting(false);

        if (!response.ok) {
            setMessage(result.error || "Could not delete organisation.");
            return;
        }

        setDeleteDialogOpen(false);
        router.replace("/dashboard?tab=members");
    };

    if (loading) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-black text-white">
                <AppleSpinner label="Loading organisation" />
            </main>
        );
    }

    if (!configured && !demoAuthBypassEnabled) {
        return <main className="flex min-h-screen items-center justify-center bg-black text-white">Supabase is not configured.</main>;
    }

    const organization = detail?.organization;
    const totalActions = detail?.usage.reduce((sum, item) => sum + Number(item.action_count || 0), 0) || 0;
    const totalTokens = detail?.usage.reduce((sum, item) => sum + Number(item.billable_tokens || 0), 0) || 0;
    const totalProviderCost = detail?.usage.reduce((sum, item) => sum + Number(item.provider_cost_cents || 0), 0) || 0;
    const totalBillableCost = detail?.usage.reduce((sum, item) => sum + Number(item.billable_cost_cents || item.cost_cents || 0), 0) || 0;
    const totalSpend = detail?.payments.filter((payment) => payment.status === "captured").reduce((sum, payment) => sum + Number(payment.amount_cents || 0), 0) || 0;
    const budgetCents = Number(organization?.usage_budget_cents || 0) || Number(organization?.money_per_seat_cents || 0) * Number(organization?.seat_count || 0);
    const usedCents = Number(organization?.usage_used_cents || totalBillableCost || 0);
    const remainingCents = Math.max(budgetCents - usedCents, 0);

    return (
        <main className="min-h-screen bg-black text-white">
            <div className="min-h-screen lg:pl-[268px]">
                <aside className="flex flex-col border-b border-white/10 bg-black px-5 py-5 lg:fixed lg:inset-y-0 lg:left-0 lg:w-[268px] lg:border-b-0 lg:border-r">
                    <Link href="/dashboard" className="flex w-max items-center gap-2 rounded-lg px-3 py-1.5 text-sm text-[#d7d7d7] transition hover:bg-white/[0.06] hover:text-white">
                        <Icon name="back" />
                        <span>Go back</span>
                    </Link>
                    <nav className="mt-8 space-y-1 text-sm">
                        {dashboardLinks.map((item) => (
                            <Link key={item.label} href={item.href} className={`flex items-center gap-3 rounded-lg px-4 py-2 transition ${item.label === "Organisation" ? "bg-[#1E1E1E] text-white" : "text-[#9a9a9a] hover:bg-white/[0.06] hover:text-white"}`}>
                                <Icon name={item.icon} />
                                {item.label}
                            </Link>
                        ))}
                    </nav>
                    <div className="mt-auto rounded-xl bg-[#0b0b0b] p-3">
                        <p className="truncate text-sm font-medium text-white">{organization?.name || "Organisation"}</p>
                        <p className="mt-1 text-xs text-[#8a8a8a]">{organization?.seat_count || 0}{organization?.seat_limit ? `/${organization.seat_limit}` : ""} seats · {formatStatus(detail?.accessGrant?.status || "manual")}</p>
                    </div>
                </aside>

                <section className="px-5 py-6 sm:px-8 lg:px-10">
                    {message ? <p className="mb-5 rounded-xl bg-[#0b0b0b] p-4 text-sm text-[#d7d7d7]">{message}</p> : null}
                    {organization ? (
                        <>
                            <header className="overflow-hidden rounded-xl bg-[#0b0b0b]">
                                <div className="relative h-44 overflow-hidden bg-[#111111]">
                                    <img src="/images/enter.svg" alt="" draggable={false} className="h-full w-full object-cover opacity-70" />
                                    <div className="absolute inset-0 bg-black/45" />
                                    <div className="absolute inset-x-0 bottom-0 p-5">
                                        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                                            <div className="flex items-center gap-4">
                                                <span className="grid h-16 w-16 place-items-center rounded-xl bg-black/80 text-lg font-medium uppercase ring-1 ring-white/10">{organization.name.slice(0, 2)}</span>
                                                <div>
                                                    <h1 className="text-2xl font-medium tracking-[-0.04em] text-white">{organization.name}</h1>
                                                    <p className="mt-1 text-sm text-[#b8b8b8]">{organization.slug || "organisation"} · created {formatLongDate(organization.created_at)}</p>
                                                </div>
                                            </div>
                                            <Link href={`/pricing?account=organization&organizationId=${organization.id}`} className="inline-flex w-max items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-[#d9d9d9]">
                                                Manage plan
                                                <Icon name="arrow" />
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            </header>

                            <div className="mt-5 flex flex-wrap gap-2">
                                {workspaceTabs.map((tab) => (
                                    <button key={tab} type="button" onClick={() => setActiveTab(tab)} className={`rounded-lg px-3 py-1.5 text-sm transition ${activeTab === tab ? "bg-[#1E1E1E] text-white" : "bg-[#0b0b0b] text-[#8a8a8a] hover:text-white"}`}>{tab}</button>
                                ))}
                            </div>

                            {activeTab === "Overview" ? (
                                <div className="mt-5 space-y-5">
                                    <div className="grid gap-3 md:grid-cols-4">
                                        <MetricCard icon="members" label="Members" value={formatNumber(detail?.members.length)} />
                                        <MetricCard icon="usage" label="Actions" value={formatNumber(totalActions)} />
                                        <MetricCard icon="credits" label="Usage remaining" value={formatMoney(remainingCents)} />
                                        <MetricCard icon="billing" label="Billable usage" value={formatMoney(totalBillableCost)} />
                                    </div>
                                    <section className="rounded-xl bg-[#0b0b0b] p-5">
                                        <h2 className="text-lg font-medium text-white">How this organisation works</h2>
                                        <div className="mt-4 grid gap-3 md:grid-cols-3">
                                            <p className="rounded-xl bg-black p-4 text-sm leading-6 text-[#8a8a8a]">Nap grants a manual organisation credit pool. Members use Nap from their own accounts while usage rolls up to this workspace.</p>
                                            <p className="rounded-xl bg-black p-4 text-sm leading-6 text-[#8a8a8a]">Invited users stay pending until they accept. This keeps access deliberate instead of silently adding people to a paid workspace.</p>
                                            <p className="rounded-xl bg-black p-4 text-sm leading-6 text-[#8a8a8a]">Admins can review per-member activity, roles, token usage, seat capacity, and grant spend from this page.</p>
                                        </div>
                                    </section>
                                    <section className="rounded-xl bg-[#0b0b0b] p-5">
                                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                            <div>
                                                <div className="flex items-center gap-2 text-white">
                                                    <Icon name="trash" />
                                                    <h2 className="text-lg font-medium">Delete organisation</h2>
                                                </div>
                                                <p className="mt-2 max-w-2xl text-sm leading-6 text-[#8a8a8a]">
                                                    Permanently delete this organisation, its members, invitations, organisation usage, and linked organisation billing records. This cannot be undone.
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setDeleteConfirmName("");
                                                    setDeleteDialogOpen(true);
                                                }}
                                                className="inline-flex w-max items-center justify-center gap-2 rounded-lg bg-[#2a0f0f] px-4 py-2 text-sm font-medium text-[#ffb4b4] transition hover:bg-[#3a1414] hover:text-white"
                                            >
                                                <Icon name="trash" />
                                                Delete organisation
                                            </button>
                                        </div>
                                    </section>
                                </div>
                            ) : null}

                            {activeTab === "Members" ? (
                                <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_360px]">
                                    <section className="rounded-xl bg-[#0b0b0b] p-5">
                                        <h2 className="text-lg font-medium text-white">Members management</h2>
                                        <p className="mt-2 text-sm text-[#8a8a8a]">Search existing Nap users or invite someone by email. They join only after accepting.</p>
                                        <div className="mt-5 grid gap-3 lg:grid-cols-[1fr_150px]">
                                            <input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search by name or email" className="min-h-10 rounded-lg bg-black px-3 py-2 text-sm text-white outline-none placeholder:text-[#5f5f5f]" />
                                            <select value={selectedRole} onChange={(event) => setSelectedRole(event.target.value)} className="min-h-10 rounded-lg bg-black px-3 py-2 text-sm text-white outline-none">
                                                <option value="member">Member</option>
                                                <option value="admin">Admin</option>
                                                <option value="billing">Billing</option>
                                                <option value="viewer">Viewer</option>
                                            </select>
                                        </div>
                                        {searching ? <p className="mt-3 text-sm text-[#8a8a8a]">Searching users...</p> : null}
                                        {searchResults.length > 0 ? (
                                            <div className="mt-4 divide-y divide-white/10 rounded-xl bg-black">
                                                {searchResults.map((result) => (
                                                    <div key={result.id} className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between">
                                                        <div className="min-w-0">
                                                            <p className="truncate text-sm font-medium text-white">{result.name}</p>
                                                            <p className="truncate text-xs text-[#8a8a8a]">{result.email}</p>
                                                        </div>
                                                        <button type="button" onClick={() => invitePerson({ profileId: result.id })} disabled={result.alreadyMember || inviting} className="rounded-lg bg-white px-3 py-2 text-xs font-medium text-black transition hover:bg-[#d9d9d9] disabled:cursor-not-allowed disabled:opacity-50">
                                                            {result.alreadyMember ? "Already member" : inviting ? "Inviting..." : "Invite"}
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : searchQuery.trim().length >= 2 && !searching ? <p className="mt-3 text-sm text-[#8a8a8a]">No existing users found. Invite by email instead.</p> : null}

                                        <form onSubmit={submitManualInvite} className="mt-5 rounded-xl bg-black p-4">
                                            <label className="text-sm font-medium text-white" htmlFor="manual-email">Invite by email</label>
                                            <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                                                <input id="manual-email" value={manualEmail} onChange={(event) => setManualEmail(event.target.value)} placeholder="teammate@company.com" className="min-h-10 flex-1 rounded-lg bg-[#0b0b0b] px-3 py-2 text-sm text-white outline-none placeholder:text-[#5f5f5f]" />
                                                <button type="submit" disabled={inviting} className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-[#d9d9d9] disabled:cursor-not-allowed disabled:opacity-60">{inviting ? "Creating..." : "Create invite"}</button>
                                            </div>
                                        </form>
                                    </section>

                                    <section className="rounded-xl bg-[#0b0b0b] p-5">
                                        <h2 className="text-lg font-medium text-white">Pending invites</h2>
                                        <div className="mt-4 space-y-3">
                                            {detail?.invitations.length ? detail.invitations.map((invite) => (
                                                <div key={invite.id} className="rounded-xl bg-black p-3">
                                                    <p className="truncate text-sm text-white">{invite.email}</p>
                                                    <p className="mt-1 text-xs text-[#8a8a8a]">{formatStatus(invite.role)} · expires {formatLongDate(invite.expires_at)}</p>
                                                </div>
                                            )) : <p className="text-sm text-[#8a8a8a]">No pending invites.</p>}
                                        </div>
                                    </section>

                                    <section className="xl:col-span-2 rounded-xl bg-[#0b0b0b] p-5">
                                        <h2 className="text-lg font-medium text-white">Active members</h2>
                                        <div className="mt-4 overflow-x-auto">
                                            <div className="min-w-[860px] divide-y divide-white/10">
                                                {detail?.members.map((member) => (
                                                    <div key={member.id} className="grid grid-cols-[1.5fr_120px_120px_120px_100px_100px] gap-4 py-4 text-sm">
                                                        <div className="min-w-0"><p className="truncate text-white">{member.name}</p><p className="truncate text-xs text-[#8a8a8a]">{member.email}</p></div>
                                                        <span className="text-[#8a8a8a]">{formatNumber(member.organizationActions)} actions</span>
                                                        <span className="text-[#8a8a8a]">{formatCompactNumber(member.organizationTokens)} tokens</span>
                                                        <span className="text-[#8a8a8a]">{formatMoney(member.organizationCostCents)} used</span>
                                                        <span className="capitalize text-[#d7d7d7]">{member.role}</span>
                                                        <button
                                                            type="button"
                                                            onClick={() => revokeMember(member)}
                                                            disabled={revokingProfileId === member.profileId}
                                                            className="rounded-lg bg-[#171717] px-3 py-2 text-xs font-medium text-[#ffb4b4] transition hover:bg-[#2a0f0f] hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
                                                        >
                                                            {revokingProfileId === member.profileId ? "Revoking..." : "Revoke"}
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </section>
                                </div>
                            ) : null}

                            {activeTab === "Usage" ? (
                                <div className="mt-5 space-y-5">
                                    <div className="grid gap-3 md:grid-cols-4">
                                        <MetricCard icon="usage" label="Raw tokens" value={formatCompactNumber(totalTokens)} />
                                        <MetricCard icon="billing" label="Provider cost" value={formatMoney(totalProviderCost)} />
                                        <MetricCard icon="billing" label="Billable usage" value={formatMoney(totalBillableCost)} />
                                        <MetricCard icon="credits" label="Usage remaining" value={formatMoney(remainingCents)} />
                                    </div>
                                    <section className="rounded-xl bg-[#0b0b0b] p-5">
                                        <h2 className="text-lg font-medium text-white">Usage per member</h2>
                                        <div className="mt-4 overflow-x-auto">
                                            <div className="min-w-[920px] divide-y divide-white/10">
                                                {detail?.members.map((member) => (
                                                    <div key={member.id} className="grid grid-cols-[1.2fr_90px_110px_110px_110px_110px_110px_110px] gap-4 py-4 text-sm">
                                                        <span className="truncate text-white">{member.name}</span>
                                                        <span className="text-[#8a8a8a]">{formatNumber(member.organizationActions)}</span>
                                                        <span className="text-[#8a8a8a]">{formatCompactNumber(member.organizationInputTokens)}</span>
                                                        <span className="text-[#8a8a8a]">{formatCompactNumber(member.organizationCachedInputTokens)}</span>
                                                        <span className="text-[#8a8a8a]">{formatCompactNumber(member.organizationOutputTokens)}</span>
                                                        <span className="text-[#8a8a8a]">{formatCompactNumber(member.organizationReasoningOutputTokens)}</span>
                                                        <span className="text-[#8a8a8a]">{formatMoney(member.organizationProviderCostCents)}</span>
                                                        <span className="text-[#d7d7d7]">{formatMoney(member.organizationCostCents)}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </section>
                                    <section className="rounded-xl bg-[#0b0b0b] p-5">
                                        <h2 className="text-lg font-medium text-white">Usage by model</h2>
                                        <div className="mt-4 divide-y divide-white/10">
                                            {detail?.modelUsage.length ? detail.modelUsage.map((item) => (
                                                <div key={item.model} className="grid gap-2 py-3 text-sm md:grid-cols-[1fr_auto_auto_auto]">
                                                    <span className="text-white">{formatModelDisplayName(item.model)}</span>
                                                    <span className="text-[#8a8a8a]">{formatNumber(item.actions)} actions</span>
                                                    <span className="text-[#8a8a8a]">{formatCompactNumber(item.tokens)} tokens</span>
                                                    <span className="text-[#d7d7d7]">{formatMoney(item.billableCostCents)}</span>
                                                </div>
                                            )) : <p className="text-sm text-[#8a8a8a]">No hosted model usage yet.</p>}
                                        </div>
                                    </section>
                                </div>
                            ) : null}

                            {activeTab === "Credits" ? (
                                <section className="mt-5 rounded-xl bg-[#0b0b0b] p-5">
                                    <h2 className="text-lg font-medium text-white">Organisation credits</h2>
                                    <div className="mt-4 grid gap-3 md:grid-cols-4">
                                        <MetricCard icon="credits" label="Budget" value={formatMoney(budgetCents)} />
                                        <MetricCard icon="usage" label="Used" value={formatMoney(usedCents)} />
                                        <MetricCard icon="credits" label="Remaining" value={formatMoney(remainingCents)} />
                                        <MetricCard icon="billing" label="Captured spend" value={formatMoney(totalSpend, detail?.payments[0]?.currency || "USD")} />
                                    </div>
                                    <p className="mt-4 max-w-3xl text-sm leading-6 text-[#8a8a8a]">Credits are tracked from the manual access grant. Nap operators set the monthly budget and seat limit, then members consume from the shared pool while their own member-level usage remains visible above.</p>
                                </section>
                            ) : null}

                            {activeTab === "Billing" ? (
                                <div className="mt-5 grid gap-5 xl:grid-cols-2">
                                    <section className="rounded-xl bg-[#0b0b0b] p-5">
                                        <h2 className="text-lg font-medium text-white">Billing options</h2>
                                        <div className="mt-4 divide-y divide-white/10">
                                            {[
                                                ["Access", formatStatus(detail?.accessGrant?.status || "Not active")],
                                                ["Seat limit", organization.seat_limit ? String(organization.seat_limit) : "Not set"],
                                                ["Billing email", organization.billing_email || "Not set"],
                                                ["Grant period start", formatLongDate(organization.usage_budget_period_start)],
                                                ["Grant period end", formatLongDate(organization.usage_budget_period_end)],
                                                ["Monthly budget", formatMoney(organization.usage_budget_cents)],
                                            ].map(([label, value]) => <div key={label} className="grid gap-1 py-3 text-sm sm:grid-cols-[180px_1fr]"><span className="text-[#8a8a8a]">{label}</span><span className="text-[#d7d7d7]">{value}</span></div>)}
                                        </div>
                                    </section>
                                    <section className="rounded-xl bg-[#0b0b0b] p-5">
                                        <h2 className="text-lg font-medium text-white">Recent payments</h2>
                                        <div className="mt-4 divide-y divide-white/10">
                                            {detail?.payments.length ? detail.payments.map((payment) => <div key={payment.id} className="grid gap-2 py-3 text-sm sm:grid-cols-[1fr_auto]"><span className="text-[#d7d7d7]">{payment.provider} · {formatStatus(payment.status)}</span><span className="text-[#8a8a8a]">{formatMoney(payment.amount_cents, payment.currency)}</span></div>) : <p className="text-sm text-[#8a8a8a]">No organisation payments yet.</p>}
                                        </div>
                                    </section>
                                    <section className="xl:col-span-2 rounded-xl bg-[#0b0b0b] p-5">
                                        <h2 className="text-lg font-medium text-white">Manual invoices</h2>
                                        <div className="mt-4 divide-y divide-white/10">
                                            {detail?.manualInvoices.length ? detail.manualInvoices.map((invoice) => {
                                                const invoiceUrl = invoice.hosted_invoice_url || invoice.pdf_url;
                                                return (
                                                    <div key={invoice.id} className="grid gap-2 py-3 text-sm md:grid-cols-[1fr_auto_auto_auto_auto]">
                                                        <span className="text-[#d7d7d7]">{invoice.invoice_number || invoice.id}</span>
                                                        <span className="text-[#8a8a8a]">{formatStatus(invoice.status)}</span>
                                                        <span className="text-[#8a8a8a]">{invoice.seats ? `${invoice.seats} seats` : "Seats not set"}</span>
                                                        <span className="text-[#8a8a8a]">{formatMoney(invoice.amount_cents, invoice.currency)}</span>
                                                        {invoiceUrl ? <Link href={invoiceUrl} className="text-white underline-offset-4 hover:underline">View</Link> : <span className="text-[#5f5f5f]">No file</span>}
                                                    </div>
                                                );
                                            }) : <p className="text-sm text-[#8a8a8a]">No manual invoices yet.</p>}
                                        </div>
                                    </section>
                                    <section className="xl:col-span-2 rounded-xl bg-[#0b0b0b] p-5">
                                        <h2 className="text-lg font-medium text-white">Billing periods</h2>
                                        <div className="mt-4 divide-y divide-white/10">
                                            {detail?.billingPeriods.length ? detail.billingPeriods.map((period) => <div key={period.id} className="grid gap-2 py-3 text-sm sm:grid-cols-[1fr_auto_auto]"><span className="text-[#d7d7d7]">{formatLongDate(period.period_start)} to {formatLongDate(period.period_end)}</span><span className="text-[#8a8a8a]">{formatCompactNumber(period.tokens_used)} used</span><span className="text-[#8a8a8a]">{formatStatus(period.status)}</span></div>) : <p className="text-sm text-[#8a8a8a]">No billing periods yet.</p>}
                                        </div>
                                    </section>
                                </div>
                            ) : null}
                        </>
                    ) : (
                        <div className="rounded-xl bg-[#0b0b0b] p-8 text-sm text-[#8a8a8a]">{message || "Organisation not found."}</div>
                    )}
                </section>
            </div>
            {deleteDialogOpen && organization ? (
                <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 px-4 backdrop-blur-sm">
                    <form onSubmit={deleteOrganisation} className="w-full max-w-md rounded-xl bg-[#0b0b0b] p-5 shadow-[0_28px_90px_rgba(0,0,0,0.7)]">
                        <h2 className="text-lg font-medium text-white">Delete organisation?</h2>
                        <p className="mt-3 text-sm leading-6 text-[#8a8a8a]">
                            This will permanently delete <span className="text-white">{organization.name}</span> and remove access for all members. Type the organisation name to confirm.
                        </p>
                        <label htmlFor="delete-organisation-name" className="mt-5 block text-sm font-medium text-white">Organisation name</label>
                        <input
                            id="delete-organisation-name"
                            value={deleteConfirmName}
                            onChange={(event) => setDeleteConfirmName(event.target.value)}
                            placeholder={organization.name}
                            autoFocus
                            className="mt-2 min-h-11 w-full rounded-lg bg-black px-3 py-2 text-sm text-white outline-none transition placeholder:text-[#5f5f5f] focus:ring-1 focus:ring-white/20"
                        />
                        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                onClick={() => setDeleteDialogOpen(false)}
                                className="rounded-lg bg-[#171717] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#222222]"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={deleting || deleteConfirmName !== organization.name}
                                className="rounded-lg bg-[#3a1414] px-4 py-2 text-sm font-medium text-[#ffb4b4] transition hover:bg-[#4a1818] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {deleting ? "Deleting..." : "Delete organisation"}
                            </button>
                        </div>
                    </form>
                </div>
            ) : null}
        </main>
    );
}
