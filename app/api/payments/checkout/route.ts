import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { createRouteClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

type CheckoutRequest = {
  plan?: "starter_30" | "pro_60";
};

type TokenPackageRow = {
  code: string;
  display_name: string;
  currency: string;
  amount_minor: number;
  tokens: number;
  active: boolean;
};

const planToPackageCode: Record<NonNullable<CheckoutRequest["plan"]>, string> = {
  starter_30: "starter_30",
  pro_60: "pro_60",
};

function getRazorpayConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET || process.env.NEXT_PUBLIC_RAZORPAY_KEY_SECRET;
  const currency = process.env.RAZORPAY_CURRENCY || process.env.NEXT_PUBLIC_RAZORPAY_CURRENCY || "INR";

  if (!keyId) {
    throw new Error("Missing RAZORPAY_KEY_ID (or NEXT_PUBLIC_RAZORPAY_KEY_ID).");
  }

  if (!keySecret) {
    throw new Error("Missing RAZORPAY_KEY_SECRET.");
  }

  return { keyId, keySecret, currency };
}

export async function POST(request: Request) {
  let body: CheckoutRequest;

  try {
    body = (await request.json()) as CheckoutRequest;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const plan = body.plan;
  if (!plan || !(plan in planToPackageCode)) {
    return NextResponse.json({ error: "Invalid plan selected." }, { status: 400 });
  }

  try {
    const routeClient = await createRouteClient();
    const {
      data: { user },
      error: userError,
    } = await routeClient.auth.getUser();

    if (userError || !user) {
      return NextResponse.json({ error: "Please sign in to continue checkout." }, { status: 401 });
    }

    const adminClient = createAdminClient();
    const packageCode = planToPackageCode[plan];
    const { data: tokenPackageData, error: packageError } = await adminClient
      .from("billing_token_packages")
      .select("code, display_name, currency, amount_minor, tokens, active")
      .eq("code", packageCode)
      .eq("active", true)
      .single();

    const tokenPackage = tokenPackageData as TokenPackageRow | null;

    if (packageError || !tokenPackage) {
      return NextResponse.json({ error: "Selected package is not available." }, { status: 400 });
    }

    const { keyId, keySecret, currency } = getRazorpayConfig();
    if (tokenPackage.currency !== currency) {
      return NextResponse.json(
        {
          error: `Currency mismatch. Package uses ${tokenPackage.currency}, Razorpay is set to ${currency}.`,
        },
        { status: 500 }
      );
    }

    const amount = tokenPackage.amount_minor;
    const receipt = `nap_${tokenPackage.code}_${Date.now()}`;

    const razorpayResponse = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount,
        currency,
        receipt,
      }),
    });

    const responseText = await razorpayResponse.text();
    const orderPayload = responseText
      ? (JSON.parse(responseText) as { id?: string; error?: { description?: string } })
      : ({} as { id?: string; error?: { description?: string } });

    if (!razorpayResponse.ok || !orderPayload.id) {
      const message = orderPayload.error?.description || "Unable to create Razorpay order.";
      return NextResponse.json({ error: message }, { status: 500 });
    }

    const { error: orderInsertError } = await adminClient.from("billing_payment_orders").insert({
      user_id: user.id,
      provider: "razorpay",
      provider_order_id: orderPayload.id,
      package_code: tokenPackage.code,
      currency: tokenPackage.currency,
      amount_minor: tokenPackage.amount_minor,
      tokens_to_credit: tokenPackage.tokens,
      status: "created",
      metadata: {
        plan,
        receipt,
      },
    });

    if (orderInsertError) {
      return NextResponse.json({ error: "Unable to persist payment order." }, { status: 500 });
    }

    return NextResponse.json({
      key: keyId,
      amount,
      currency,
      orderId: orderPayload.id,
      name: "nap",
      description: tokenPackage.display_name,
      package: {
        code: tokenPackage.code,
        tokens: tokenPackage.tokens,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to create Razorpay order.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
