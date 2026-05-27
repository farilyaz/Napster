import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { canViewOrganization, getAuthenticatedProfile } from "../_utils";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
    try {
        const { user, profileId, error: authError } = await getAuthenticatedProfile(request);
        if (!user || !profileId) {
            return NextResponse.json({ error: authError || "Login required." }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const organizationId = searchParams.get("organizationId") || "";

        if (!organizationId) {
            return NextResponse.json({ error: "organizationId is required." }, { status: 400 });
        }

        const admin = createSupabaseAdminClient();
        const allowed = await canViewOrganization(admin, organizationId, profileId);

        if (!allowed) {
            return NextResponse.json({ error: "You do not have access to this organisation." }, { status: 403 });
        }

        const today = new Date();
        const usageStart = new Date(today);
        usageStart.setDate(today.getDate() - 90);
        const usageStartKey = usageStart.toISOString().slice(0, 10);

        const [organizationResult, membersResult, usageResult, usageEventsResult, paymentsResult, billingResult, invitationsResult] = await Promise.all([
            admin
                .from("organizations")
                .select("id, name, slug, billing_email, money_per_seat_cents, seat_count, plan_slug, subscription_status, current_period_start, current_period_end, next_billing_at, included_tokens, purchased_tokens, used_tokens, remaining_tokens, usage_budget_cents, usage_used_cents, usage_budget_period_start, usage_budget_period_end, monthly_action_limit, metadata, created_at")
                .eq("id", organizationId)
                .maybeSingle(),
            admin
                .from("organization_members")
                .select("id, profile_id, role, is_active, joined_at")
                .eq("organization_id", organizationId)
                .eq("is_active", true)
                .order("joined_at", { ascending: true }),
            admin
                .from("usage_rollups_daily")
                .select("usage_date, profile_id, input_tokens, output_tokens, cached_tokens, billable_tokens, cost_cents, action_count, security_review_count, uncached_input_tokens, cached_input_tokens, reasoning_output_tokens, exact_total_tokens, provider_cost_cents, billable_cost_cents")
                .eq("organization_id", organizationId)
                .gte("usage_date", usageStartKey)
                .order("usage_date", { ascending: true }),
            admin
                .from("usage_events")
                .select("profile_id, public_model_slug, upstream_model, input_tokens, output_tokens, cached_input_tokens, uncached_input_tokens, reasoning_output_tokens, exact_total_tokens, provider_cost_cents, billable_cost_cents, cost_cents, created_at")
                .eq("organization_id", organizationId)
                .gte("created_at", usageStart.toISOString())
                .order("created_at", { ascending: false })
                .limit(500),
            admin
                .from("payments")
                .select("id, amount_cents, currency, status, provider, paid_at, created_at")
                .eq("organization_id", organizationId)
                .order("created_at", { ascending: false })
                .limit(12),
            admin
                .from("billing_periods")
                .select("id, period_start, period_end, amount_due_cents, amount_paid_cents, tokens_included, tokens_used, action_count, status")
                .eq("organization_id", organizationId)
                .order("period_start", { ascending: false })
                .limit(12),
            admin
                .from("organization_invitations")
                .select("id, email, role, status, expires_at, created_at")
                .eq("organization_id", organizationId)
                .eq("status", "pending")
                .order("created_at", { ascending: false }),
        ]);

        if (organizationResult.error || !organizationResult.data) {
            return NextResponse.json({ error: organizationResult.error?.message || "Organisation not found." }, { status: 404 });
        }

        if (membersResult.error || usageResult.error || usageEventsResult.error || paymentsResult.error || billingResult.error) {
            return NextResponse.json({ error: membersResult.error?.message || usageResult.error?.message || usageEventsResult.error?.message || paymentsResult.error?.message || billingResult.error?.message || "Could not load organisation." }, { status: 500 });
        }

        const members = membersResult.data || [];
        const profileIds = members.map((member) => member.profile_id);
        const [{ data: profiles, error: profilesError }, { data: accounts, error: accountsError }] = profileIds.length > 0
            ? await Promise.all([
                admin
                    .from("profiles")
                    .select("id, email, full_name, avatar_url")
                    .in("id", profileIds),
                admin
                    .from("individual_accounts")
                    .select("profile_id, included_tokens, purchased_tokens, used_tokens, remaining_tokens")
                    .in("profile_id", profileIds),
            ])
            : [{ data: [], error: null }, { data: [], error: null }];

        if (profilesError || accountsError) {
            return NextResponse.json({ error: profilesError?.message || accountsError?.message || "Could not load member profiles." }, { status: 500 });
        }

        const profileById = new Map((profiles || []).map((profile) => [profile.id, profile]));
        const accountByProfileId = new Map((accounts || []).map((account) => [account.profile_id, account]));
        const usageByProfileId = new Map<string, {
            actions: number;
            tokens: number;
            costCents: number;
            providerCostCents: number;
            inputTokens: number;
            cachedInputTokens: number;
            outputTokens: number;
            reasoningOutputTokens: number;
        }>();
        const usageByModel = new Map<string, {
            model: string;
            upstreamModel: string | null;
            actions: number;
            tokens: number;
            providerCostCents: number;
            billableCostCents: number;
        }>();

        for (const item of usageResult.data || []) {
            if (!item.profile_id) continue;
            const current = usageByProfileId.get(item.profile_id) || {
                actions: 0,
                tokens: 0,
                costCents: 0,
                providerCostCents: 0,
                inputTokens: 0,
                cachedInputTokens: 0,
                outputTokens: 0,
                reasoningOutputTokens: 0,
            };
            usageByProfileId.set(item.profile_id, {
                actions: current.actions + Number(item.action_count || 0),
                tokens: current.tokens + Number(item.billable_tokens || 0),
                costCents: current.costCents + Number(item.billable_cost_cents || item.cost_cents || 0),
                providerCostCents: current.providerCostCents + Number(item.provider_cost_cents || 0),
                inputTokens: current.inputTokens + Number(item.input_tokens || 0),
                cachedInputTokens: current.cachedInputTokens + Number(item.cached_input_tokens || item.cached_tokens || 0),
                outputTokens: current.outputTokens + Number(item.output_tokens || 0),
                reasoningOutputTokens: current.reasoningOutputTokens + Number(item.reasoning_output_tokens || 0),
            });
        }

        for (const item of usageEventsResult.data || []) {
            const key = item.public_model_slug || item.upstream_model || "unknown";
            const current = usageByModel.get(key) || {
                model: key,
                upstreamModel: item.upstream_model || null,
                actions: 0,
                tokens: 0,
                providerCostCents: 0,
                billableCostCents: 0,
            };
            usageByModel.set(key, {
                ...current,
                actions: current.actions + 1,
                tokens: current.tokens + (Number(item.exact_total_tokens || 0) || Number(item.input_tokens || 0) + Number(item.output_tokens || 0)),
                providerCostCents: current.providerCostCents + Number(item.provider_cost_cents || 0),
                billableCostCents: current.billableCostCents + Number(item.billable_cost_cents || item.cost_cents || 0),
            });
        }

        const invitationError = invitationsResult.error?.message || null;

        return NextResponse.json({
            organization: organizationResult.data,
            members: members.map((member) => {
                const profile = profileById.get(member.profile_id);
                const account = accountByProfileId.get(member.profile_id);
                const memberUsage = usageByProfileId.get(member.profile_id) || {
                    actions: 0,
                    tokens: 0,
                    costCents: 0,
                    providerCostCents: 0,
                    inputTokens: 0,
                    cachedInputTokens: 0,
                    outputTokens: 0,
                    reasoningOutputTokens: 0,
                };

                return {
                    id: member.id,
                    profileId: member.profile_id,
                    name: profile?.full_name || profile?.email?.split("@")[0] || "Nap user",
                    email: profile?.email || "No email",
                    avatarUrl: profile?.avatar_url || null,
                    role: member.role,
                    isActive: member.is_active,
                    joinedAt: member.joined_at,
                    includedTokens: account?.included_tokens || 0,
                    purchasedTokens: account?.purchased_tokens || 0,
                    usedTokens: account?.used_tokens || 0,
                    remainingTokens: account?.remaining_tokens || 0,
                    organizationActions: memberUsage.actions,
                    organizationTokens: memberUsage.tokens,
                    organizationCostCents: memberUsage.costCents,
                    organizationProviderCostCents: memberUsage.providerCostCents,
                    organizationInputTokens: memberUsage.inputTokens,
                    organizationCachedInputTokens: memberUsage.cachedInputTokens,
                    organizationOutputTokens: memberUsage.outputTokens,
                    organizationReasoningOutputTokens: memberUsage.reasoningOutputTokens,
                };
            }),
            usage: usageResult.data || [],
            modelUsage: Array.from(usageByModel.values()).sort((a, b) => b.billableCostCents - a.billableCostCents),
            payments: paymentsResult.data || [],
            billingPeriods: billingResult.data || [],
            invitations: invitationError ? [] : invitationsResult.data || [],
            invitationError,
        });
    } catch (error) {
        return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error." }, { status: 500 });
    }
}
