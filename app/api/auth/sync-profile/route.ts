import { createSupabaseAdminClient, createSupabaseAuthClient } from "@/lib/supabase/admin";
import { getAvatarUrlFromUser, getDisplayNameFromUser } from "@/lib/profile";
import { NextRequest, NextResponse } from "next/server";

function getBearerToken(request: NextRequest) {
    const header = request.headers.get("authorization") || "";
    const [scheme, token] = header.split(" ");
    return scheme?.toLowerCase() === "bearer" ? token : null;
}

export async function POST(request: NextRequest) {
    try {
        const accessToken = getBearerToken(request);
        if (!accessToken) {
            return NextResponse.json({ error: "Login required before syncing profile." }, { status: 401 });
        }

        const authClient = createSupabaseAuthClient(accessToken);
        const { data: userResult, error: userError } = await authClient.auth.getUser(accessToken);

        if (userError || !userResult.user) {
            return NextResponse.json({ error: "Invalid or expired login." }, { status: 401 });
        }

        const user = userResult.user;
        const email = user.email || "";
        const displayName = getDisplayNameFromUser(user);
        const avatarUrl = getAvatarUrlFromUser(user);
        const now = new Date().toISOString();
        const admin = createSupabaseAdminClient();

        const { error: authUpdateError } = await admin.auth.admin.updateUserById(user.id, {
            user_metadata: {
                ...user.user_metadata,
                full_name: displayName,
                name: displayName,
                display_name: displayName,
                avatar_url: avatarUrl || user.user_metadata?.avatar_url || null,
            },
        });

        if (authUpdateError) {
            return NextResponse.json({ error: authUpdateError.message }, { status: 500 });
        }

        const { error: profileError } = await admin
            .from("profiles")
            .upsert({
                id: user.id,
                email: email.toLowerCase(),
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

        const { error: accountError } = await admin
            .from("individual_accounts")
            .upsert({
                profile_id: profileId,
                billing_email: email.toLowerCase(),
                display_name: displayName,
                updated_at: now,
            }, { onConflict: "profile_id" });

        if (accountError) {
            return NextResponse.json({ error: accountError.message }, { status: 500 });
        }

        return NextResponse.json({ displayName, avatarUrl, canonicalProfileId: profileId });
    } catch (error) {
        return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error." }, { status: 500 });
    }
}
