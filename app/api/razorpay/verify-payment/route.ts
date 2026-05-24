import { createSupabaseAdminClient, createSupabaseAuthClient } from "@/lib/supabase/admin";
import { resolveCanonicalProfileId } from "@/lib/canonical-profile";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

type VerifyBody = {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
};

function getBearerToken(request: NextRequest) {
    const header = request.headers.get("authorization") || "";
    const [scheme, token] = header.split(" ");
    return scheme?.toLowerCase() === "bearer" ? token : null;
}

function verifySignature(body: VerifyBody) {
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) throw new Error("Missing RAZORPAY_KEY_SECRET.");

    const expected = crypto
        .createHmac("sha256", keySecret)
        .update(`${body.razorpay_order_id}|${body.razorpay_payment_id}`)
        .digest("hex");

    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(body.razorpay_signature));
}

export async function POST(request: NextRequest) {
    try {
        const accessToken = getBearerToken(request);
        if (!accessToken) {
            return NextResponse.json({ error: "Login required before payment verification." }, { status: 401 });
        }

        const body = (await request.json()) as VerifyBody;
        if (!body.razorpay_order_id || !body.razorpay_payment_id || !body.razorpay_signature) {
            return NextResponse.json({ error: "Missing Razorpay verification fields." }, { status: 400 });
        }

        const authClient = createSupabaseAuthClient(accessToken);
        const { data: userResult, error: userError } = await authClient.auth.getUser(accessToken);

        if (userError || !userResult.user) {
            return NextResponse.json({ error: "Invalid or expired login." }, { status: 401 });
        }

        if (!verifySignature(body)) {
            return NextResponse.json({ error: "Invalid Razorpay signature." }, { status: 400 });
        }

        const admin = createSupabaseAdminClient();
        const profileId = await resolveCanonicalProfileId(admin, userResult.user.id);
        const { data: payment, error: paymentError } = await admin
            .from("payments")
            .select("id, subscription_id, account_kind, profile_id, organization_id, plan_id, amount_cents, currency, seats, metadata")
            .eq("razorpay_order_id", body.razorpay_order_id)
            .single();

        if (paymentError || !payment) {
            return NextResponse.json({ error: "Payment record not found." }, { status: 404 });
        }

        if (payment.account_kind === "individual" && payment.profile_id !== profileId) {
            return NextResponse.json({ error: "Payment does not belong to this user." }, { status: 403 });
        }

        const now = new Date();
        const billingCycle = payment.metadata?.billingCycle === "yearly" ? "yearly" : "monthly";
        const periodEnd = new Date(now);
        if (billingCycle === "yearly") {
            periodEnd.setFullYear(periodEnd.getFullYear() + 1);
        } else {
            periodEnd.setMonth(periodEnd.getMonth() + 1);
        }

        await admin
            .from("payments")
            .update({
                status: "captured",
                razorpay_payment_id: body.razorpay_payment_id,
                razorpay_signature: body.razorpay_signature,
                paid_at: now.toISOString(),
            })
            .eq("id", payment.id);

        await admin
            .from("subscriptions")
            .update({
                status: "active",
                latest_razorpay_payment_id: body.razorpay_payment_id,
                current_period_start: now.toISOString(),
                current_period_end: periodEnd.toISOString(),
                next_billing_at: periodEnd.toISOString(),
            })
            .eq("id", payment.subscription_id);

        const { data: plan } = await admin
            .from("plans")
            .select("slug, included_tokens, monthly_action_limit")
            .eq("id", payment.plan_id)
            .single();

        const includedTokens = Number(plan?.included_tokens || 0) * Number(payment.seats || 1) * (billingCycle === "yearly" ? 12 : 1);

        const { data: period } = await admin
            .from("billing_periods")
            .insert({
                subscription_id: payment.subscription_id,
                account_kind: payment.account_kind,
                profile_id: payment.profile_id,
                organization_id: payment.organization_id,
                period_start: now.toISOString(),
                period_end: periodEnd.toISOString(),
                billing_date: now.toISOString().slice(0, 10),
                amount_due_cents: payment.amount_cents,
                amount_paid_cents: payment.amount_cents,
                tokens_included: includedTokens,
                status: "paid",
            })
            .select("id")
            .single();

        if (payment.account_kind === "individual") {
            await admin
                .from("individual_accounts")
                .update({
                    plan_slug: plan?.slug || "hobby",
                    subscription_status: "active",
                    current_period_start: now.toISOString(),
                    current_period_end: periodEnd.toISOString(),
                    next_billing_at: periodEnd.toISOString(),
                    included_tokens: includedTokens,
                    monthly_action_limit: plan?.monthly_action_limit || null,
                    used_tokens: 0,
                })
                .eq("profile_id", payment.profile_id);
        } else {
            await admin
                .from("organizations")
                .update({
                    plan_slug: plan?.slug || "enterprise",
                    subscription_status: "active",
                    current_period_start: now.toISOString(),
                    current_period_end: periodEnd.toISOString(),
                    next_billing_at: periodEnd.toISOString(),
                    included_tokens: includedTokens,
                    monthly_action_limit: plan?.monthly_action_limit || null,
                    used_tokens: 0,
                })
                .eq("id", payment.organization_id);
        }

        await admin.from("token_ledger").insert({
            account_kind: payment.account_kind,
            profile_id: payment.profile_id,
            organization_id: payment.organization_id,
            subscription_id: payment.subscription_id,
            billing_period_id: period?.id,
            payment_id: payment.id,
            reason: "payment",
            tokens_delta: includedTokens,
            description: "Subscription token grant after Razorpay payment",
        });

        return NextResponse.json({ ok: true, subscriptionId: payment.subscription_id });
    } catch (error) {
        return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error." }, { status: 500 });
    }
}
