import { getAvatarUrlFromUser, getDisplayNameFromUser } from "@/lib/profile";
import { createSupabaseAdminClient, createSupabaseAuthClient } from "@/lib/supabase/admin";
import { NextRequest, NextResponse } from "next/server";

type CreateOrganizationBody = {
    name?: string;
};

function getBearerToken(request: NextRequest) {
    const header = request.headers.get("authorization") || "";
    const [scheme, token] = header.split(" ");
    return scheme?.toLowerCase() === "bearer" ? token : null;
}

function createSlug(value: string) {
    const base = value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 42) || "organisation";

    return `${base}-${Math.random().toString(36).slice(2, 7)}`;
}

export async function POST(request: NextRequest) {
    try {
        const accessToken = getBearerToken(request);
        if (!accessToken) {
            return NextResponse.json({ error: "Login required before creating an organisation." }, { status: 401 });
        }

        const body = (await request.json()) as CreateOrganizationBody;
        const name = body.name?.trim();

        if (!name || name.length < 2) {
            return NextResponse.json({ error: "Organisation name must be at least 2 characters." }, { status: 400 });
        }

        const authClient = createSupabaseAuthClient(accessToken);
        const { data: userResult, error: userError } = await authClient.auth.getUser(accessToken);

        if (userError || !userResult.user) {
            return NextResponse.json({ error: "Invalid or expired login." }, { status: 401 });
        }

        const user = userResult.user;
        const email = (user.email || "").toLowerCase();
        const displayName = getDisplayNameFromUser(user);
        const avatarUrl = getAvatarUrlFromUser(user);
        const admin = createSupabaseAdminClient();
        const now = new Date().toISOString();

        const { error: profileError } = await admin
            .from("profiles")
            .upsert({
                id: user.id,
                email,
                full_name: displayName,
                avatar_url: avatarUrl,
                last_login_at: now,
                updated_at: now,
            }, { onConflict: "id" });

        if (profileError) {
            return NextResponse.json({ error: profileError.message }, { status: 500 });
        }

        const { data: canonicalProfileId, error: canonicalError } = await admin
            .rpc("merge_profiles_for_email", {
                login_profile_id: user.id,
                raw_email: email,
            });

        if (canonicalError) {
            return NextResponse.json({ error: canonicalError.message }, { status: 500 });
        }

        const profileId = (canonicalProfileId as string | null) || user.id;

        const { data: account } = await admin
            .from("individual_accounts")
            .upsert({
                profile_id: profileId,
                billing_email: email,
                display_name: displayName,
                updated_at: now,
            }, { onConflict: "profile_id" })
            .select("id")
            .single();

        const { data: organization, error: organizationError } = await admin
            .from("organizations")
            .insert({
                name,
                slug: createSlug(name),
                admin_profile_id: profileId,
                billing_email: email,
                seat_count: 1,
                plan_slug: "enterprise",
                subscription_status: "incomplete",
                metadata: { workspaceType: "organization", logoUrl: "/images/enter.jpeg" },
            })
            .select("id, name, slug, seat_count, plan_slug, subscription_status, metadata, created_at")
            .single();

        if (organizationError || !organization) {
            return NextResponse.json({ error: organizationError?.message || "Could not create organisation." }, { status: 500 });
        }

        const { error: memberError } = await admin
            .from("organization_members")
            .insert({
                organization_id: organization.id,
                profile_id: profileId,
                individual_account_id: account?.id || null,
                role: "owner",
                is_active: true,
                joined_at: now,
            });

        if (memberError) {
            return NextResponse.json({ error: memberError.message }, { status: 500 });
        }

        return NextResponse.json({ organization });
    } catch (error) {
        return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error." }, { status: 500 });
    }
}
