import { getAuthenticatedProfile } from "@/app/api/organizations/_utils";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { NextRequest, NextResponse } from "next/server";

type DeleteAccountBody = {
    confirmationName?: string;
};

type ProfileRow = {
    id: string;
    email: string | null;
    full_name: string | null;
    canonical_profile_id?: string | null;
};

function getVerificationName(profile: Pick<ProfileRow, "email" | "full_name"> | null) {
    return (profile?.full_name?.trim() || profile?.email?.split("@")[0] || "NAP").toUpperCase();
}

function isMissingCanonicalColumn(error: { code?: string; message?: string } | null) {
    return error?.code === "42703" || /canonical_profile_id/i.test(error?.message || "");
}

export async function POST(request: NextRequest) {
    try {
        const { user, profileId, error: authError } = await getAuthenticatedProfile(request);
        if (!user || !profileId) {
            return NextResponse.json({ error: authError || "Login required." }, { status: 401 });
        }

        const body = (await request.json()) as DeleteAccountBody;
        const confirmationName = body.confirmationName?.trim() || "";
        const admin = createSupabaseAdminClient();

        const profileResult = await admin
            .from("profiles")
            .select("id, email, full_name, canonical_profile_id")
            .eq("id", profileId)
            .maybeSingle();

        if (profileResult.error && !isMissingCanonicalColumn(profileResult.error)) {
            return NextResponse.json({ error: profileResult.error.message }, { status: 500 });
        }

        const profile = (profileResult.data || null) as ProfileRow | null;
        const verificationName = getVerificationName(profile || { email: user.email || null, full_name: null });

        if (confirmationName !== verificationName) {
            return NextResponse.json({ error: "Type your profile name in capital letters to confirm deletion." }, { status: 400 });
        }

        let profileRows: ProfileRow[] = profile ? [profile] : [{ id: profileId, email: user.email || null, full_name: null }];

        if (!profileResult.error) {
            const relatedProfilesResult = await admin
                .from("profiles")
                .select("id, email, full_name, canonical_profile_id")
                .or(`id.eq.${profileId},canonical_profile_id.eq.${profileId}`);

            if (relatedProfilesResult.error && !isMissingCanonicalColumn(relatedProfilesResult.error)) {
                return NextResponse.json({ error: relatedProfilesResult.error.message }, { status: 500 });
            }

            if (relatedProfilesResult.data) {
                profileRows = relatedProfilesResult.data as ProfileRow[];
            }
        }

        const profileIds = Array.from(new Set([...profileRows.map((item) => item.id), user.id, profileId].filter(Boolean)));

        await admin
            .from("profiles")
            .update({ default_organization_id: null })
            .in("id", profileIds);

        const ownedOrganizationsResult = await admin
            .from("organizations")
            .select("id")
            .in("admin_profile_id", profileIds);

        if (ownedOrganizationsResult.error) {
            return NextResponse.json({ error: ownedOrganizationsResult.error.message }, { status: 500 });
        }

        const ownedOrganizationIds = (ownedOrganizationsResult.data || []).map((organization) => organization.id).filter(Boolean);

        if (ownedOrganizationIds.length > 0) {
            const { error: organizationDeleteError } = await admin
                .from("organizations")
                .delete()
                .in("id", ownedOrganizationIds);

            if (organizationDeleteError) {
                return NextResponse.json({ error: organizationDeleteError.message }, { status: 500 });
            }
        }

        await admin
            .from("organization_invitations")
            .delete()
            .in("profile_id", profileIds);

        for (const id of profileIds) {
            const { error: deleteUserError } = await admin.auth.admin.deleteUser(id);

            if (deleteUserError && !/not found|does not exist/i.test(deleteUserError.message)) {
                return NextResponse.json({ error: deleteUserError.message }, { status: 500 });
            }

            if (deleteUserError) {
                await admin.from("profiles").delete().eq("id", id);
            }
        }

        return NextResponse.json({ ok: true });
    } catch (error) {
        return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error." }, { status: 500 });
    }
}
