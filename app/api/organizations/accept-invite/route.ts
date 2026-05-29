import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { organizationSeatStatus, seatLimitExceededResponse } from "../_access";
import { getAuthenticatedProfile } from "../_utils";
import { NextRequest, NextResponse } from "next/server";

type AcceptInviteBody = {
    invitationId?: string;
};

export async function POST(request: NextRequest) {
    try {
        const { user, profileId, error: authError } = await getAuthenticatedProfile(request);
        if (!user || !profileId) {
            return NextResponse.json({ error: authError || "Login required." }, { status: 401 });
        }

        const body = (await request.json()) as AcceptInviteBody;
        const invitationId = body.invitationId || "";

        if (!invitationId) {
            return NextResponse.json({ error: "invitationId is required." }, { status: 400 });
        }

        const admin = createSupabaseAdminClient();
        const { data: invitation, error: invitationError } = await admin
            .from("organization_invitations")
            .select("id, organization_id, email, profile_id, role, status, expires_at")
            .eq("id", invitationId)
            .maybeSingle();

        if (invitationError || !invitation) {
            return NextResponse.json({ error: invitationError?.message || "Invitation not found." }, { status: 404 });
        }

        const inviteEmail = (invitation.email || "").toLowerCase();
        const userEmail = (user.email || "").toLowerCase();
        const matchesUser = invitation.profile_id === user.id || invitation.profile_id === profileId || inviteEmail === userEmail;

        if (!matchesUser) {
            return NextResponse.json({ error: "This invitation belongs to another email address." }, { status: 403 });
        }

        if (invitation.status !== "pending") {
            return NextResponse.json({ error: "This invitation is no longer pending." }, { status: 409 });
        }

        if (new Date(invitation.expires_at).getTime() < Date.now()) {
            await admin
                .from("organization_invitations")
                .update({ status: "expired", updated_at: new Date().toISOString() })
                .eq("id", invitation.id);
            return NextResponse.json({ error: "This invitation has expired." }, { status: 410 });
        }

        const { data: existingMember } = await admin
            .from("organization_members")
            .select("id")
            .eq("organization_id", invitation.organization_id)
            .eq("profile_id", profileId)
            .eq("is_active", true)
            .maybeSingle();

        if (!existingMember) {
            const seats = await organizationSeatStatus(admin, invitation.organization_id);
            if (seats.error) {
                return NextResponse.json({ error: "Could not verify organization seats.", code: "seat_lookup_failed" }, { status: 500 });
            }
            if (seats.seatLimit !== null && seats.activeCount >= seats.seatLimit) {
                return seatLimitExceededResponse();
            }
        }

        const { data: account } = await admin
            .from("individual_accounts")
            .select("id")
            .eq("profile_id", profileId)
            .maybeSingle();

        const now = new Date().toISOString();
        const { error: memberError } = await admin
            .from("organization_members")
            .upsert({
                organization_id: invitation.organization_id,
                profile_id: profileId,
                individual_account_id: account?.id || null,
                role: invitation.role,
                is_active: true,
                invited_at: now,
                joined_at: now,
                updated_at: now,
            }, { onConflict: "organization_id,profile_id" });

        if (memberError) {
            return NextResponse.json({ error: memberError.message }, { status: 500 });
        }

        await admin
            .from("organization_invitations")
            .update({ status: "accepted", profile_id: profileId, accepted_at: now, updated_at: now })
            .eq("id", invitation.id);

        const { count } = await admin
            .from("organization_members")
            .select("id", { count: "exact", head: true })
            .eq("organization_id", invitation.organization_id)
            .eq("is_active", true);

        await admin
            .from("organizations")
            .update({ seat_count: Math.max(count || 1, 1), updated_at: now })
            .eq("id", invitation.organization_id);

        return NextResponse.json({ ok: true, organizationId: invitation.organization_id });
    } catch (error) {
        return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error." }, { status: 500 });
    }
}
