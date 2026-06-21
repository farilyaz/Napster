import { getAvatarUrlFromUser, getDisplayNameFromUser } from "@/lib/profile";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getAuthenticatedProfile } from "@/app/api/organizations/_utils";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

type DashboardState = "no_access" | "access_active_no_usage" | "access_active_with_usage" | "organization_setup_needed";

export async function GET(request: NextRequest) {
    try {
        const { user, profileId, error: authError } = await getAuthenticatedProfile(request);
        if (!user || !profileId) {
            return NextResponse.json({ error: authError || "Login required." }, { status: 401 });
        }

        const admin = createSupabaseAdminClient();
        const today = new Date();
        const usageStart = new Date(today);
        usageStart.setDate(today.getDate() - 180);
        const usageStartKey = usageStart.toISOString().slice(0, 10);

        const [
            profileResult,
            accountResult,
            subscriptionResult,
            plansResult,
            usageResult,
            usageEventsCountResult,
            paymentsResult,
            billingResult,
            membershipsResult,
            ownedOrganizationsResult,
        ] = await Promise.all([
            admin
                .from("profiles")
                .select("full_name, avatar_url")
                .eq("id", profileId)
                .maybeSingle(),
            admin
                .from("individual_accounts")
                .select("display_name, plan_slug, subscription_status, included_tokens, purchased_tokens, used_tokens, remaining_tokens, monthly_action_limit, current_period_start, current_period_end, next_billing_at")
                .eq("profile_id", profileId)
                .maybeSingle(),
            admin
                .from("subscriptions")
                .select("plan_id, status, amount_cents, currency, current_period_start, current_period_end, next_billing_at")
                .eq("profile_id", profileId)
                .in("status", ["active", "trialing", "past_due"])
                .order("created_at", { ascending: false })
                .limit(1)
                .maybeSingle(),
            admin
                .from("plans")
                .select("id, slug, name, price_cents, currency, interval, included_tokens, monthly_action_limit")
                .eq("account_kind", "individual")
                .order("price_cents", { ascending: true }),
            admin
                .from("usage_rollups_daily")
                .select("usage_date, input_tokens, output_tokens, cached_tokens, billable_tokens, exact_total_tokens, cost_cents, billable_cost_cents, action_count, security_review_count")
                .eq("profile_id", profileId)
                .gte("usage_date", usageStartKey)
                .order("usage_date", { ascending: true }),
            admin
                .from("usage_events")
                .select("id", { count: "exact", head: true })
                .eq("profile_id", profileId)
                .gte("created_at", usageStart.toISOString()),
            admin
                .from("manual_payments")
                .select("id, amount_cents, currency, status, provider, paid_at, created_at")
                .eq("profile_id", profileId)
                .order("created_at", { ascending: false })
                .limit(12),
            admin
                .from("billing_invoices")
                .select("id, invoice_number, status, currency, amount_cents, seats, period_start, period_end, issued_at, due_at, paid_at, hosted_invoice_url, pdf_url")
                .eq("profile_id", profileId)
                .order("issued_at", { ascending: false })
                .limit(12),
            admin
                .from("organization_members")
                .select("organization_id")
                .eq("profile_id", profileId)
                .eq("is_active", true),
            admin
                .from("organizations")
                .select("id")
                .eq("admin_profile_id", profileId),
        ]);

        const errors = [
            profileResult.error,
            accountResult.error,
            subscriptionResult.error,
            plansResult.error,
            usageResult.error,
            usageEventsCountResult.error,
            paymentsResult.error,
            billingResult.error,
            membershipsResult.error,
            ownedOrganizationsResult.error,
        ].filter(Boolean);

        if (errors.length > 0) {
            return NextResponse.json({ error: errors[0]?.message || "Could not load dashboard data." }, { status: 500 });
        }

        const organizationIds = Array.from(new Set([
            ...(membershipsResult.data || []).map((membership) => membership.organization_id),
            ...(ownedOrganizationsResult.data || []).map((organization) => organization.id),
        ].filter(Boolean)));

        const organizationsResult = organizationIds.length > 0
            ? await admin
                .from("organizations")
                .select("id, name, slug, seat_count, plan_slug, subscription_status, metadata, created_at")
                .in("id", organizationIds)
                .order("created_at", { ascending: false })
            : { data: [], error: null };

        if (organizationsResult.error) {
            return NextResponse.json({ error: organizationsResult.error.message || "Could not load organisations." }, { status: 500 });
        }

        const nowIso = new Date().toISOString();
        const accessGrantColumns = "id, account_kind, profile_id, organization_id, status, seat_limit, usage_budget_cents, usage_used_cents, usage_reserved_cents, period_start, period_end, metadata, created_at";
        const individualGrantResult = await admin
            .from("access_grants")
            .select(accessGrantColumns)
            .eq("account_kind", "individual")
            .eq("profile_id", profileId)
            .eq("status", "active")
            .or(`period_start.is.null,period_start.lte.${nowIso}`)
            .or(`period_end.is.null,period_end.gt.${nowIso}`)
            .order("period_end", { ascending: false, nullsFirst: false })
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();
        const organizationGrantResult = organizationIds.length > 0
            ? await admin
                .from("access_grants")
                .select(accessGrantColumns)
                .eq("account_kind", "organization")
                .in("organization_id", organizationIds)
                .eq("status", "active")
                .or(`period_start.is.null,period_start.lte.${nowIso}`)
                .or(`period_end.is.null,period_end.gt.${nowIso}`)
                .order("period_end", { ascending: false, nullsFirst: false })
                .order("created_at", { ascending: false })
                .limit(1)
                .maybeSingle()
            : { data: null, error: null };

        if (individualGrantResult.error || organizationGrantResult.error) {
            return NextResponse.json({ error: individualGrantResult.error?.message || organizationGrantResult.error?.message || "Could not load dashboard access." }, { status: 500 });
        }

        const profile = profileResult.data;
        const account = accountResult.data;
        const displayName = account?.display_name || profile?.full_name || getDisplayNameFromUser(user);
        const avatarUrl = profile?.avatar_url || getAvatarUrlFromUser(user) || undefined;
        const accessGrant = organizationGrantResult.data || individualGrantResult.data || null;
        const activeSubscriptionStatuses = new Set(["active", "trialing", "past_due"]);
        const hasLegacySubscription = activeSubscriptionStatuses.has(subscriptionResult.data?.status || "") || activeSubscriptionStatuses.has(account?.subscription_status || "");
        const rollupBillableTokens = (usageResult.data || []).reduce((sum, item) => sum + Number(item.billable_tokens || 0), 0);
        const rollupRequests = (usageResult.data || []).reduce((sum, item) => sum + Number(item.action_count || 0), 0);
        const eventCount = usageEventsCountResult.count || 0;
        const grantUsedCents = Number(accessGrant?.usage_used_cents || 0);
        const grantReservedCents = Number(accessGrant?.usage_reserved_cents || 0);
        const grantBudgetCents = Number(accessGrant?.usage_budget_cents || 0);
        const hasDashboardShell = Boolean(profile || account);
        const hasAccess = Boolean(accessGrant || hasLegacySubscription || hasDashboardShell);
        const hasUsage = rollupBillableTokens > 0 || rollupRequests > 0 || eventCount > 0 || grantUsedCents > 0;
        let dashboardState: DashboardState = "no_access";

        if (hasAccess) {
            dashboardState = hasUsage ? "access_active_with_usage" : "access_active_no_usage";
        }

        if ((accessGrant || hasLegacySubscription) && !individualGrantResult.data && organizationIds.length === 0 && !hasLegacySubscription) {
            dashboardState = "organization_setup_needed";
        }

        const accountPlanSlug = account?.plan_slug || organizationsResult.data?.[0]?.plan_slug || null;
        const subscriptionPlan = (plansResult.data || []).find((plan) => plan.id === subscriptionResult.data?.plan_id);
        const accountPlan = (plansResult.data || []).find((plan) => plan.slug === accountPlanSlug);
        const grantMetadata = accessGrant?.metadata && typeof accessGrant.metadata === "object" ? accessGrant.metadata as Record<string, unknown> : {};
        const planName = subscriptionPlan?.name || accountPlan?.name || readString(grantMetadata.planName) || "Manual access";
        const exactTokens = (usageResult.data || []).reduce((sum, item) => sum + Number(item.exact_total_tokens || item.billable_tokens || 0), 0);
        const requestCount = (usageResult.data || []).reduce((sum, item) => sum + Number(item.action_count || 0), 0);

        return NextResponse.json({
            user: {
                id: profileId,
                email: user.email || "user@nap-code.com",
                name: displayName,
                avatarUrl,
            },
            data: {
                account: account || null,
                subscription: subscriptionResult.data || null,
                plans: plansResult.data || [],
                usage: usageResult.data || [],
                usageEvents: [],
                payments: paymentsResult.data || [],
                billingPeriods: [],
                invoices: billingResult.data || [],
                organizations: organizationsResult.data || [],
                accessGrant,
                dashboardState,
                entitlement: {
                    planSlug: subscriptionPlan?.slug || accountPlanSlug || readString(grantMetadata.planSlug) || "manual",
                    planName,
                    status: accessGrant?.status || subscriptionResult.data?.status || account?.subscription_status || "inactive",
                    periodStart: accessGrant?.period_start || subscriptionResult.data?.current_period_start || account?.current_period_start || null,
                    periodEnd: accessGrant?.period_end || subscriptionResult.data?.current_period_end || account?.current_period_end || null,
                    budgetCents: grantBudgetCents,
                    usedCents: grantUsedCents,
                    reservedCents: grantReservedCents,
                    remainingCents: Math.max(grantBudgetCents - grantUsedCents - grantReservedCents, 0),
                    exactTokens,
                    requestCount,
                    seats: accessGrant?.seat_limit || organizationsResult.data?.[0]?.seat_count || 1,
                    currency: subscriptionResult.data?.currency || billingResult.data?.[0]?.currency || "USD",
                },
            },
        });
    } catch (error) {
        return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error." }, { status: 500 });
    }
}

function readString(value: unknown) {
    return typeof value === "string" && value.trim() ? value.trim() : null;
}
