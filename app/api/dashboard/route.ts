import { getAvatarUrlFromUser, getDisplayNameFromUser } from "@/lib/profile";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getAuthenticatedProfile } from "@/app/api/organizations/_utils";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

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
            usageEventsResult,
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
                .select("usage_date, input_tokens, output_tokens, cached_tokens, billable_tokens, cost_cents, action_count, security_review_count")
                .eq("profile_id", profileId)
                .gte("usage_date", usageStartKey)
                .order("usage_date", { ascending: true }),
            admin
                .from("usage_events")
                .select("id, public_model_slug, model_name, input_tokens, output_tokens, cached_tokens, billable_tokens, exact_total_tokens, cost_cents, billable_cost_cents, status, created_at")
                .eq("profile_id", profileId)
                .gte("created_at", usageStart.toISOString())
                .order("created_at", { ascending: false })
                .limit(200),
            admin
                .from("payments")
                .select("id, amount_cents, currency, status, provider, paid_at, created_at")
                .eq("profile_id", profileId)
                .order("created_at", { ascending: false })
                .limit(12),
            admin
                .from("billing_periods")
                .select("id, period_start, period_end, amount_due_cents, amount_paid_cents, tokens_included, tokens_used, action_count, status")
                .eq("profile_id", profileId)
                .order("period_start", { ascending: false })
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
            usageEventsResult.error,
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

        const profile = profileResult.data;
        const account = accountResult.data;
        const displayName = account?.display_name || profile?.full_name || getDisplayNameFromUser(user);
        const avatarUrl = profile?.avatar_url || getAvatarUrlFromUser(user) || undefined;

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
                usageEvents: usageEventsResult.data || [],
                payments: paymentsResult.data || [],
                billingPeriods: billingResult.data || [],
                organizations: organizationsResult.data || [],
            },
        });
    } catch (error) {
        return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error." }, { status: 500 });
    }
}
