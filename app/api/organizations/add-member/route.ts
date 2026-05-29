import { createSupabaseAdminClient, createSupabaseAuthClient } from "@/lib/supabase/admin";
import { resolveCanonicalProfileId } from "@/lib/canonical-profile";
import { organizationSeatStatus, seatLimitExceededResponse } from "../_access";
import { NextRequest, NextResponse } from "next/server";

type AddMemberBody = {
    organizationId?: string;
    profileId?: string;
    role?: "owner" | "admin" | "billing" | "member" | "viewer";
};

function getBearerToken(request: NextRequest) {
    const header = request.headers.get("authorization") || "";
    const [scheme, token] = header.split(" ");
    return scheme?.toLowerCase() === "bearer" ? token : null;
}

async function canManageOrganization(admin: ReturnType<typeof createSupabaseAdminClient>, organizationId: string, profileId: string) {
    const { data: organization } = await admin
        .from("organizations")
        .select("admin_profile_id")
        .eq("id", organizationId)
        .maybeSingle();

    if (organization?.admin_profile_id === profileId) return true;

    const { data: membership } = await admin
        .from("organization_members")
        .select("id")
        .eq("organization_id", organizationId)
        .eq("profile_id", profileId)
        .eq("is_active", true)
        .in("role", ["owner", "admin"])
        .maybeSingle();

    return Boolean(membership);
}

export async function POST(request: NextRequest) {
    try {
        const accessToken = getBearerToken(request);
        if (!accessToken) {
            return NextResponse.json({ error: "Login required before adding members." }, { status: 401 });
        }

        const body = (await request.json()) as AddMemberBody;
        const organizationId = body.organizationId;
        const profileId = body.profileId;
        const role = body.role || "member";

        if (!organizationId || !profileId) {
            return NextResponse.json({ error: "organizationId and profileId are required." }, { status: 400 });
        }

        const authClient = createSupabaseAuthClient(accessToken);
        const { data: userResult, error: userError } = await authClient.auth.getUser(accessToken);

        if (userError || !userResult.user) {
            return NextResponse.json({ error: "Invalid or expired login." }, { status: 401 });
        }

        const admin = createSupabaseAdminClient();
        const managerProfileId = await resolveCanonicalProfileId(admin, userResult.user.id);
        const allowed = await canManageOrganization(admin, organizationId, managerProfileId);

        if (!allowed) {
            return NextResponse.json({ error: "You need owner or admin access to add members." }, { status: 403 });
        }

        const { data: existingMember } = await admin
            .from("organization_members")
            .select("id")
            .eq("organization_id", organizationId)
            .eq("profile_id", profileId)
            .eq("is_active", true)
            .maybeSingle();

        if (!existingMember) {
            const seats = await organizationSeatStatus(admin, organizationId);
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
                organization_id: organizationId,
                profile_id: profileId,
                individual_account_id: account?.id || null,
                role,
                is_active: true,
                joined_at: now,
                updated_at: now,
            }, { onConflict: "organization_id,profile_id" });

        if (memberError) {
            return NextResponse.json({ error: memberError.message }, { status: 500 });
        }

        const { count } = await admin
            .from("organization_members")
            .select("id", { count: "exact", head: true })
            .eq("organization_id", organizationId)
            .eq("is_active", true);

        const seatCount = Math.max(count || 1, 1);

        await admin
            .from("organizations")
            .update({ seat_count: seatCount, updated_at: now })
            .eq("id", organizationId);

        return NextResponse.json({ ok: true, seatCount });
    } catch (error) {
        return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error." }, { status: 500 });
    }
}
