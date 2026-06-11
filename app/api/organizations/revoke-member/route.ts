import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { canManageOrganization, getAuthenticatedProfile } from "../_utils";
import { NextRequest, NextResponse } from "next/server";

type RevokeMemberBody = {
    organizationId?: string;
    profileId?: string;
};

export async function POST(request: NextRequest) {
    try {
        const { user, profileId: managerProfileId, error: authError } = await getAuthenticatedProfile(request);
        if (!user || !managerProfileId) {
            return NextResponse.json({ error: authError || "Login required." }, { status: 401 });
        }

        const body = (await request.json()) as RevokeMemberBody;
        const organizationId = body.organizationId || "";
        const targetProfileId = body.profileId || "";

        if (!organizationId || !targetProfileId) {
            return NextResponse.json({ error: "organizationId and profileId are required." }, { status: 400 });
        }

        const admin = createSupabaseAdminClient();
        const allowed = await canManageOrganization(admin, organizationId, managerProfileId);

        if (!allowed) {
            return NextResponse.json({ error: "You need owner or admin access to revoke members." }, { status: 403 });
        }

        const { data: member, error: memberError } = await admin
            .from("organization_members")
            .select("id, role, is_active")
            .eq("organization_id", organizationId)
            .eq("profile_id", targetProfileId)
            .maybeSingle<{ id: string; role: string | null; is_active: boolean | null }>();

        if (memberError || !member) {
            return NextResponse.json({ error: memberError?.message || "Member not found." }, { status: 404 });
        }

        if (!member.is_active) {
            const seatCount = await syncSeatCount(admin, organizationId);
            return NextResponse.json({ ok: true, seatCount });
        }

        if (member.role === "owner") {
            const { count, error: ownerCountError } = await admin
                .from("organization_members")
                .select("id", { count: "exact", head: true })
                .eq("organization_id", organizationId)
                .eq("is_active", true)
                .eq("role", "owner");

            if (ownerCountError) {
                return NextResponse.json({ error: ownerCountError.message }, { status: 500 });
            }

            if ((count || 0) <= 1) {
                return NextResponse.json({
                    error: "Add another owner before revoking this member.",
                    code: "last_owner_required",
                }, {
                    status: 409,
                    headers: { "X-Nap-Error-Code": "last_owner_required" },
                });
            }
        }

        const now = new Date().toISOString();
        const { error: updateError } = await admin
            .from("organization_members")
            .update({ is_active: false, updated_at: now })
            .eq("id", member.id);

        if (updateError) {
            return NextResponse.json({ error: updateError.message }, { status: 500 });
        }

        const seatCount = await syncSeatCount(admin, organizationId);
        return NextResponse.json({ ok: true, seatCount });
    } catch (error) {
        return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error." }, { status: 500 });
    }
}

async function syncSeatCount(admin: ReturnType<typeof createSupabaseAdminClient>, organizationId: string) {
    const { count } = await admin
        .from("organization_members")
        .select("id", { count: "exact", head: true })
        .eq("organization_id", organizationId)
        .eq("is_active", true);

    const seatCount = Math.max(count || 0, 0);

    await admin
        .from("organizations")
        .update({ seat_count: seatCount, updated_at: new Date().toISOString() })
        .eq("id", organizationId);

    return seatCount;
}
