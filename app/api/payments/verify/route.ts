import crypto from "crypto";
import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { createRouteClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

type VerifyRequest = {
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
};

type ApplyPaymentResult = {
  tokens_credited: number;
  balance_tokens: number;
};

export async function POST(request: Request) {
  let body: VerifyRequest;

  try {
    body = (await request.json()) as VerifyRequest;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const orderId = body.razorpay_order_id;
  const paymentId = body.razorpay_payment_id;
  const signature = body.razorpay_signature;

  if (!orderId || !paymentId || !signature) {
    return NextResponse.json({ error: "Missing payment verification details." }, { status: 400 });
  }

  const routeClient = await createRouteClient();
  const {
    data: { user },
    error: userError,
  } = await routeClient.auth.getUser();

  if (userError || !user) {
    return NextResponse.json({ error: "Please sign in to verify payment." }, { status: 401 });
  }

  const secret = process.env.RAZORPAY_KEY_SECRET || process.env.NEXT_PUBLIC_RAZORPAY_KEY_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Missing RAZORPAY_KEY_SECRET." }, { status: 500 });
  }

  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  if (expectedSignature !== signature) {
    return NextResponse.json({ error: "Payment signature verification failed." }, { status: 400 });
  }

  const adminClient = createAdminClient();
  const { data: rpcData, error: rpcError } = await adminClient.rpc("apply_successful_payment", {
    p_provider_order_id: orderId,
    p_provider_payment_id: paymentId,
    p_provider_signature: signature,
    p_user_id: user.id,
  });

  if (rpcError) {
    return NextResponse.json({ error: rpcError.message || "Unable to apply payment." }, { status: 500 });
  }

  const applied = (rpcData as ApplyPaymentResult[] | null)?.[0];
  if (!applied) {
    return NextResponse.json({ error: "Unable to apply payment." }, { status: 500 });
  }

  return NextResponse.json({
    verified: true,
    tokensCredited: applied.tokens_credited,
    balanceTokens: applied.balance_tokens,
  });
}
