import { createSupabaseAdminClient, createSupabaseAuthClient } from "@/lib/supabase/admin";
import { isMissingCanonicalProfileFeature, resolveCanonicalProfileId } from "@/lib/canonical-profile";
import { NextRequest, NextResponse } from "next/server";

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

export async function GET(request: NextRequest) {
    try {
        const accessToken = getBearerToken(request);
        if (!accessToken) {
            return NextResponse.json({ error: "Login required before searching users." }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const organizationId = searchParams.get("organizationId") || "";
        const query = (searchParams.get("q") || "").trim();

        if (!organizationId) {
            return NextResponse.json({ error: "organizationId is required." }, { status: 400 });
        }

        if (query.length < 2) {
            return NextResponse.json({ users: [] });
        }

        const authClient = createSupabaseAuthClient(accessToken);
        const { data: userResult, error: userError } = await authClient.auth.getUser(accessToken);

        if (userError || !userResult.user) {
            return NextResponse.json({ error: "Invalid or expired login." }, { status: 401 });
        }

        const admin = createSupabaseAdminClient();
        const profileId = await resolveCanonicalProfileId(admin, userResult.user.id);
        const allowed = await canManageOrganization(admin, organizationId, profileId);

        if (!allowed) {
            return NextResponse.json({ error: "You need owner or admin access to search users." }, { status: 403 });
        }

        const pattern = `%${query.replace(/[%,()_]/g, "")}%`;
        const canonicalResult = await admin
            .from("profiles")
            .select("id, email, full_name, avatar_url, canonical_profile_id")
            .or(`email.ilike.${pattern},full_name.ilike.${pattern}`)
            .limit(8);

        let profiles = canonicalResult.data;
        let profileError = canonicalResult.error;

        if (profileError && isMissingCanonicalProfileFeature(profileError)) {
            const basicResult = await admin
                .from("profiles")
                .select("id, email, full_name, avatar_url")
                .or(`email.ilike.${pattern},full_name.ilike.${pattern}`)
                .limit(8);

            profiles = (basicResult.data || []).map((profile) => ({ ...profile, canonical_profile_id: profile.id }));
            profileError = basicResult.error;
        }

        if (profileError) {
            return NextResponse.json({ error: profileError.message }, { status: 500 });
        }

        const canonicalProfiles = (profiles || []).filter((profile) => !profile.canonical_profile_id || profile.canonical_profile_id === profile.id);
        const profileIds = canonicalProfiles.map((profile) => profile.id);
        const { data: existingMembers } = profileIds.length > 0
            ? await admin
                .from("organization_members")
                .select("profile_id")
                .eq("organization_id", organizationId)
                .in("profile_id", profileIds)
                .eq("is_active", true)
            : { data: [] };
        const existingIds = new Set((existingMembers || []).map((member) => member.profile_id));

        return NextResponse.json({
            users: canonicalProfiles.map((profile) => ({
                id: profile.id,
                email: profile.email,
                name: profile.full_name || profile.email?.split("@")[0] || "Nap user",
                avatarUrl: profile.avatar_url,
                alreadyMember: existingIds.has(profile.id),
            })),
        });
    } catch (error) {
        return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error." }, { status: 500 });
    }
}
