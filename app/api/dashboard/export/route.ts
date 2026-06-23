import { getAuthenticatedProfile } from "@/app/api/organizations/_utils";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
    const { profileId, error: authError } = await getAuthenticatedProfile(request);
    if (!profileId) return Response.json({ error: authError || "Login required." }, { status: 401 });
    const kind = request.nextUrl.searchParams.get("kind") === "billing" ? "billing" : "usage";
    const admin = createSupabaseAdminClient();

    if (kind === "billing") {
        const { data, error } = await admin
            .from("billing_invoices")
            .select("invoice_number,status,currency,amount_cents,seats,period_start,period_end,issued_at,due_at,paid_at")
            .eq("profile_id", profileId)
            .order("issued_at", { ascending: false });
        if (error) return Response.json({ error: error.message }, { status: 500 });
        return csvResponse("nap-billing.csv", [
            ["invoice_number", "status", "currency", "amount_cents", "seats", "period_start", "period_end", "issued_at", "due_at", "paid_at"],
            ...(data || []).map((row) => [row.invoice_number, row.status, row.currency, row.amount_cents, row.seats, row.period_start, row.period_end, row.issued_at, row.due_at, row.paid_at]),
        ]);
    }

    const { data, error } = await admin
        .from("usage_events")
        .select("created_at,public_model_slug,input_tokens,output_tokens,cached_input_tokens,reasoning_output_tokens,exact_total_tokens,provider_cost_cents,billable_cost_cents,status")
        .eq("profile_id", profileId)
        .order("created_at", { ascending: false });
    if (error) return Response.json({ error: error.message }, { status: 500 });
    return csvResponse("nap-usage.csv", [
        ["created_at", "model", "input_tokens", "output_tokens", "cached_input_tokens", "reasoning_output_tokens", "total_tokens", "provider_cost_cents", "plan_cost_cents", "status"],
        ...(data || []).map((row) => [row.created_at, row.public_model_slug, row.input_tokens, row.output_tokens, row.cached_input_tokens, row.reasoning_output_tokens, row.exact_total_tokens, row.provider_cost_cents, row.billable_cost_cents, row.status]),
    ]);
}

function csvResponse(filename: string, rows: unknown[][]) {
    const body = rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
    return new Response(body, {
        headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="${filename}"`,
            "Cache-Control": "no-store",
        },
    });
}

function csvCell(value: unknown) {
    const text = value === null || value === undefined ? "" : String(value);
    return `"${text.replaceAll('"', '""')}"`;
}
