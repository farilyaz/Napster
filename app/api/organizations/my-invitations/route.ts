import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getAuthenticatedProfile } from "../_utils";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
    try {
        const { user, profileId, error: authError } = await getAuthenticatedProfile(request);
        if (!user || !profileId) {
            return NextResponse.json({ error: authError || "Login required." }, { status: 401 });
        }

        const email = (user.email || "").toLowerCase();
        const admin = createSupabaseAdminClient();
        const invitationQuery = admin
            .from("organization_invitations")
            .select("id, organization_id, email, role, status, expires_at, created_at")
            .eq("status", "pending")
            .order("created_at", { ascending: false });

        const { data: invitations, error } = email
            ? await invitationQuery.or(`profile_id.eq.${profileId},profile_id.eq.${user.id},email.ilike.${email}`)
            : await invitationQuery.in("profile_id", [profileId, user.id]);

        if (error) {
            return NextResponse.json({ invitations: [], setupMissing: true, error: error.message }, { status: 200 });
        }

        const organizationIds = [...new Set((invitations || []).map((invite) => invite.organization_id))];
        const { data: organizations } = organizationIds.length > 0
            ? await admin
                .from("organizations")
                .select("id, name, slug, seat_count, plan_slug, subscription_status, metadata, created_at")
                .in("id", organizationIds)
            : { data: [] };

        const organizationById = new Map((organizations || []).map((organization) => [organization.id, organization]));

        return NextResponse.json({
            invitations: (invitations || []).map((invite) => ({
                ...invite,
                organization: organizationById.get(invite.organization_id) || null,
            })),
            setupMissing: false,
        });
    } catch (error) {
        return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error." }, { status: 500 });
    }
}
