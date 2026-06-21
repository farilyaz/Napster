import { canViewOrganization, getAuthenticatedProfile } from "@/app/api/organizations/_utils";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const { profileId, error: authError } = await getAuthenticatedProfile(request);
    if (!profileId) return Response.json({ error: authError || "Login required." }, { status: 401 });
    const { id } = await params;
    const admin = createSupabaseAdminClient();
    const { data: invoice, error } = await admin
        .from("billing_invoices")
        .select("id,invoice_number,status,currency,amount_cents,seats,period_start,period_end,issued_at,due_at,paid_at,profile_id,organization_id,hosted_invoice_url,pdf_url")
        .eq("id", id)
        .maybeSingle();
    if (error) return Response.json({ error: error.message }, { status: 500 });
    if (!invoice) return Response.json({ error: "Invoice not found." }, { status: 404 });
    const allowed = invoice.profile_id === profileId
        || Boolean(invoice.organization_id && await canViewOrganization(admin, invoice.organization_id, profileId));
    if (!allowed) return Response.json({ error: "Invoice not found." }, { status: 404 });

    const externalUrl = safeHttpsUrl(invoice.pdf_url) || safeHttpsUrl(invoice.hosted_invoice_url);
    if (externalUrl) return Response.redirect(externalUrl, 302);
    const number = escapeHtml(invoice.invoice_number || invoice.id);
    return new Response(`<!doctype html><html><head><title>Invoice ${number}</title><meta name="robots" content="noindex"></head><body><main><h1>Invoice ${number}</h1><p>Status: ${escapeHtml(invoice.status)}</p><p>Amount: ${escapeHtml(invoice.currency)} ${(Number(invoice.amount_cents || 0) / 100).toFixed(2)}</p><p>Period: ${escapeHtml(invoice.period_start || "-")} to ${escapeHtml(invoice.period_end || "-")}</p></main></body></html>`, {
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
    });
}

function safeHttpsUrl(value: unknown) {
    if (typeof value !== "string") return null;
    try {
        const url = new URL(value);
        return url.protocol === "https:" ? url : null;
    } catch {
        return null;
    }
}

function escapeHtml(value: unknown) {
    return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] || char);
}
