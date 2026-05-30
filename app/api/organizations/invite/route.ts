import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createOrganizationInviteEmail } from "@/lib/email-templates";
import { organizationSeatStatus, seatLimitExceededResponse } from "../_access";
import { canManageOrganization, getAuthenticatedProfile, normalizeRole } from "../_utils";
import { NextRequest, NextResponse } from "next/server";

type InviteBody = {
    organizationId?: string;
    email?: string;
    profileId?: string;
    role?: string;
};

async function sendInviteEmail({ request, email, organizationName, inviteId, role }: { request: NextRequest; email: string; organizationName: string; inviteId: string; role: string }) {
    const resendKey = process.env.RESEND_API_KEY;
    const from = process.env.INVITE_FROM_EMAIL || "Nap Code <support@nap-code.com>";

    if (!resendKey) return { sent: false, reason: "RESEND_API_KEY is not configured." };

    const origin = request.nextUrl.origin;
    const acceptUrl = `${origin}/dashboard?acceptInvite=${encodeURIComponent(inviteId)}`;
    const emailTemplate = createOrganizationInviteEmail({
        acceptUrl,
        email,
        expiresIn: "14 days",
        logoUrl: `${origin}/images/enterprise.svg`,
        organizationName,
        role,
    });

    const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            from,
            to: email,
            subject: emailTemplate.subject,
            html: emailTemplate.html,
            text: emailTemplate.text,
        }),
    });

    if (!response.ok) {
        return { sent: false, reason: "Email provider rejected the invite." };
    }

    return { sent: true, reason: null };
}

export async function POST(request: NextRequest) {
    try {
        const { user, profileId, error: authError } = await getAuthenticatedProfile(request);
        if (!user || !profileId) {
            return NextResponse.json({ error: authError || "Login required." }, { status: 401 });
        }

        const body = (await request.json()) as InviteBody;
        const organizationId = body.organizationId || "";
        const role = normalizeRole(body.role);

        if (!organizationId) {
            return NextResponse.json({ error: "organizationId is required." }, { status: 400 });
        }

        const admin = createSupabaseAdminClient();
        const allowed = await canManageOrganization(admin, organizationId, profileId);

        if (!allowed) {
            return NextResponse.json({ error: "You need owner or admin access to invite people." }, { status: 403 });
        }

        const { data: organization, error: organizationError } = await admin
            .from("organizations")
            .select("id, name")
            .eq("id", organizationId)
            .maybeSingle();

        if (organizationError || !organization) {
            return NextResponse.json({ error: organizationError?.message || "Organisation not found." }, { status: 404 });
        }

        let inviteeProfile: { id: string; email: string; full_name: string | null } | null = null;

        if (body.profileId) {
            const { data: profile } = await admin
                .from("profiles")
                .select("id, email, full_name")
                .eq("id", body.profileId)
                .maybeSingle();
            inviteeProfile = profile || null;
        }

        const email = (inviteeProfile?.email || body.email || "").trim().toLowerCase();
        if (!email || !/\S+@\S+\.\S+/.test(email)) {
            return NextResponse.json({ error: "A valid email is required." }, { status: 400 });
        }

        if (!inviteeProfile) {
            const { data: profile } = await admin
                .from("profiles")
                .select("id, email, full_name")
                .eq("email", email)
                .maybeSingle();
            inviteeProfile = profile || null;
        }

        if (inviteeProfile) {
            const { data: existingMember } = await admin
                .from("organization_members")
                .select("id")
                .eq("organization_id", organizationId)
                .eq("profile_id", inviteeProfile.id)
                .eq("is_active", true)
                .maybeSingle();

            if (existingMember) {
                return NextResponse.json({ error: "This user is already in the organisation." }, { status: 409 });
            }
        }

        const { data: pendingInvite, error: pendingInviteError } = await admin
            .from("organization_invitations")
            .select("id")
            .eq("organization_id", organizationId)
            .eq("status", "pending")
            .ilike("email", email)
            .maybeSingle();

        if (pendingInviteError) {
            return NextResponse.json({ error: `${pendingInviteError.message}. Make sure the organisation invitation schema has been applied.` }, { status: 500 });
        }

        if (!pendingInvite) {
            const seats = await organizationSeatStatus(admin, organizationId);
            if (seats.error) {
                return NextResponse.json({ error: "Could not verify organization seats.", code: "seat_lookup_failed" }, { status: 500 });
            }
            if (seats.seatLimit !== null && seats.activeCount + seats.pendingCount >= seats.seatLimit) {
                return seatLimitExceededResponse();
            }
        }

        const now = new Date().toISOString();
        const invitePayload = {
            organization_id: organizationId,
            email,
            profile_id: inviteeProfile?.id || null,
            invited_by: profileId,
            role,
            status: "pending",
            expires_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: now,
            metadata: { source: "dashboard" },
        };

        const invitationQuery = pendingInvite
            ? admin
                .from("organization_invitations")
                .update(invitePayload)
                .eq("id", pendingInvite.id)
            : admin
                .from("organization_invitations")
                .insert(invitePayload);

        const { data: invitation, error: inviteError } = await invitationQuery
            .select("id, email, role, status, expires_at, created_at")
            .single();

        if (inviteError || !invitation) {
            return NextResponse.json({ error: inviteError?.message || "Could not create invitation. Make sure the organisation invitation schema has been applied." }, { status: 500 });
        }

        const emailResult = await sendInviteEmail({ request, email, organizationName: organization.name, inviteId: invitation.id, role });

        return NextResponse.json({ invitation, emailSent: emailResult.sent, emailMessage: emailResult.reason });
    } catch (error) {
        return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error." }, { status: 500 });
    }
}
