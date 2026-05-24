import { createSupabaseAdminClient, createSupabaseAuthClient } from "@/lib/supabase/admin";
import { getAvatarUrlFromUser, getDisplayNameFromUser, type ProfileUser } from "@/lib/profile";
import { resolveCanonicalProfileId } from "@/lib/canonical-profile";
import { NextRequest, NextResponse } from "next/server";

type BillingCycle = "monthly" | "yearly";

type CreateOrderBody = {
    planSlug: string;
    billingCycle?: BillingCycle;
    accountKind?: "individual" | "organization";
    organizationId?: string;
    seats?: number;
};

const testPaymentAmounts: Record<string, number> = {
    hobby: 0,
    pro: 100,
    ultra: 200,
};

type PaymentUser = ProfileUser & { id: string };

function getBearerToken(request: NextRequest) {
    const header = request.headers.get("authorization") || "";
    const [scheme, token] = header.split(" ");
    return scheme?.toLowerCase() === "bearer" ? token : null;
}

async function ensureBillingProfile(admin: ReturnType<typeof createSupabaseAdminClient>, user: PaymentUser) {
    const fullName = getDisplayNameFromUser(user);
    const avatarUrl = getAvatarUrlFromUser(user);
    const email = (user.email || "").toLowerCase();

    const { error: profileError } = await admin
        .from("profiles")
            .upsert({
                id: user.id,
                email,
            full_name: fullName,
            avatar_url: avatarUrl,
            last_login_at: new Date().toISOString(),
        }, { onConflict: "id" });

    if (profileError) {
        throw new Error(profileError.message);
    }

    const { data: canonicalProfileId, error: canonicalError } = await admin
        .rpc("merge_profiles_for_email", {
            login_profile_id: user.id,
            raw_email: email,
        });

    if (canonicalError) {
        throw new Error(canonicalError.message);
    }

    const profileId = (canonicalProfileId as string | null) || await resolveCanonicalProfileId(admin, user.id);

    const { error: accountError } = await admin
        .from("individual_accounts")
        .upsert({
            profile_id: profileId,
            billing_email: email,
            display_name: fullName,
        }, { onConflict: "profile_id", ignoreDuplicates: true });

    if (accountError) {
        throw new Error(accountError.message);
    }

    return profileId;
}

async function createRazorpayOrder(params: { amountCents: number; currency: string; receipt: string; notes: Record<string, string> }) {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
        throw new Error("Missing RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET.");
    }

    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const response = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
            Authorization: `Basic ${auth}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            amount: params.amountCents,
            currency: params.currency,
            receipt: params.receipt,
            notes: params.notes,
        }),
    });

    const payload = await response.json();

    if (!response.ok) {
        throw new Error(payload?.error?.description || "Failed to create Razorpay order.");
    }

    return payload as { id: string; amount: number; currency: string; status: string };
}

export async function POST(request: NextRequest) {
    try {
        const accessToken = getBearerToken(request);
        if (!accessToken) {
            return NextResponse.json({ error: "Login required before payment." }, { status: 401 });
        }

        const body = (await request.json()) as CreateOrderBody;
        const accountKind = body.accountKind || "individual";
        const billingCycle: BillingCycle = body.billingCycle === "yearly" ? "yearly" : "monthly";
        const seats = Math.max(body.seats || 1, 1);

        const authClient = createSupabaseAuthClient(accessToken);
        const { data: userResult, error: userError } = await authClient.auth.getUser(accessToken);

        if (userError || !userResult.user) {
            return NextResponse.json({ error: "Invalid or expired login." }, { status: 401 });
        }

        const user = userResult.user;
        const admin = createSupabaseAdminClient();
        const profileId = await ensureBillingProfile(admin, user);

        const { data: plan, error: planError } = await admin
            .from("plans")
            .select("id, slug, name, account_kind, price_cents, currency, included_tokens")
            .eq("slug", body.planSlug)
            .single();

        if (planError || !plan) {
            return NextResponse.json({ error: "Plan not found." }, { status: 404 });
        }

        if (plan.account_kind !== accountKind) {
            return NextResponse.json({ error: "Plan does not match account kind." }, { status: 400 });
        }

        if (accountKind === "organization" && !body.organizationId) {
            return NextResponse.json({ error: "organizationId is required for organization billing." }, { status: 400 });
        }

        if (accountKind === "organization") {
            const { data: membership } = await admin
                .from("organization_members")
                .select("id, role")
                .eq("organization_id", body.organizationId)
                .eq("profile_id", profileId)
                .eq("is_active", true)
                .in("role", ["owner", "admin", "billing"])
                .maybeSingle();

            if (!membership) {
                return NextResponse.json({ error: "You must be an organization admin or billing user to pay." }, { status: 403 });
            }
        }

        const billingMultiplier = billingCycle === "yearly" ? 10 : 1;
        const calculatedAmountCents = (accountKind === "organization" ? plan.price_cents * seats : plan.price_cents) * billingMultiplier;
        const testAmountCents = accountKind === "individual" ? testPaymentAmounts[plan.slug] : undefined;
        const amountCents = testAmountCents ?? calculatedAmountCents;
        const paymentCurrency = testAmountCents !== undefined ? "INR" : plan.currency || "USD";

        const { data: subscription, error: subscriptionError } = await admin
            .from("subscriptions")
            .insert({
                account_kind: accountKind,
                profile_id: accountKind === "individual" ? profileId : null,
                organization_id: accountKind === "organization" ? body.organizationId : null,
                plan_id: plan.id,
                status: "incomplete",
                seats,
                amount_cents: amountCents,
                currency: paymentCurrency,
                metadata: { billingCycle },
            })
            .select("id")
            .single();

        if (subscriptionError || !subscription) {
            return NextResponse.json({ error: subscriptionError?.message || "Could not create subscription." }, { status: 500 });
        }

        const order = await createRazorpayOrder({
            amountCents,
            currency: paymentCurrency,
            receipt: `nap_${subscription.id}`.slice(0, 40),
            notes: {
                user_id: user.id,
                profile_id: profileId,
                subscription_id: subscription.id,
                plan_slug: plan.slug,
                account_kind: accountKind,
                billing_cycle: billingCycle,
            },
        });

        const { data: payment, error: paymentError } = await admin
            .from("payments")
            .insert({
                subscription_id: subscription.id,
                account_kind: accountKind,
                profile_id: accountKind === "individual" ? profileId : null,
                organization_id: accountKind === "organization" ? body.organizationId : null,
                plan_id: plan.id,
                status: "created",
                provider: "razorpay",
                amount_cents: amountCents,
                currency: paymentCurrency,
                seats,
                razorpay_order_id: order.id,
                raw_payload: order,
                metadata: { billingCycle },
            })
            .select("id")
            .single();

        if (paymentError || !payment) {
            return NextResponse.json({ error: paymentError?.message || "Could not record payment." }, { status: 500 });
        }

        await admin
            .from("subscriptions")
            .update({ latest_razorpay_order_id: order.id })
            .eq("id", subscription.id);

        return NextResponse.json({
            orderId: order.id,
            paymentRecordId: payment.id,
            subscriptionId: subscription.id,
            keyId: process.env.RAZORPAY_KEY_ID,
            amount: order.amount,
            currency: order.currency,
        });
    } catch (error) {
        return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error." }, { status: 500 });
    }
}
