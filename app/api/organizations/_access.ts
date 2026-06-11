import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

type SupabaseAdmin = ReturnType<typeof createSupabaseAdminClient>;

export async function organizationSeatStatus(admin: SupabaseAdmin, organizationId: string) {
    const [{ data: grant, error: grantError }, { data: organization, error: organizationError }, active, pending] = await Promise.all([
        admin
            .from("access_grants")
            .select("seat_limit")
            .eq("account_kind", "organization")
            .eq("organization_id", organizationId)
            .eq("status", "active")
            .or(`period_start.is.null,period_start.lte.${new Date().toISOString()}`)
            .or(`period_end.is.null,period_end.gt.${new Date().toISOString()}`)
            .order("period_end", { ascending: false, nullsFirst: false })
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle<{ seat_limit: number | null }>(),
        admin
            .from("organizations")
            .select("seat_limit")
            .eq("id", organizationId)
            .maybeSingle<{ seat_limit: number | null }>(),
        admin
            .from("organization_members")
            .select("id", { count: "exact", head: true })
            .eq("organization_id", organizationId)
            .eq("is_active", true),
        admin
            .from("organization_invitations")
            .select("id", { count: "exact", head: true })
            .eq("organization_id", organizationId)
            .eq("status", "pending"),
    ]);

    if (grantError || organizationError || active.error || pending.error) {
        return {
            error: grantError || organizationError || active.error || pending.error,
            seatLimit: null,
            activeCount: active.count || 0,
            pendingCount: pending.count || 0,
        };
    }

    return {
        error: null,
        seatLimit: grant?.seat_limit ?? organization?.seat_limit ?? null,
        activeCount: active.count || 0,
        pendingCount: pending.count || 0,
    };
}

export function seatLimitExceededResponse() {
    return NextResponse.json({
        error: "Your team seats are full.",
        code: "seat_limit_exceeded",
    }, {
        status: 409,
        headers: { "X-Nap-Error-Code": "seat_limit_exceeded" },
    });
}

export function seatLookupFailedResponse() {
    return NextResponse.json({
        error: "Could not verify organization seats.",
        code: "seat_lookup_failed",
    }, {
        status: 500,
        headers: { "X-Nap-Error-Code": "seat_lookup_failed" },
    });
}
