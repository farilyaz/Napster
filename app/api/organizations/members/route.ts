import { createSupabaseAdminClient, createSupabaseAuthClient } from "@/lib/supabase/admin";
import { NextRequest, NextResponse } from "next/server";

function getBearerToken(request: NextRequest) {
    const header = request.headers.get("authorization") || "";
    const [scheme, token] = header.split(" ");
    return scheme?.toLowerCase() === "bearer" ? token : null;
}

async function canViewOrganization(admin: ReturnType<typeof createSupabaseAdminClient>, organizationId: string, profileId: string) {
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
        .maybeSingle();

    return Boolean(membership);
}

export async function GET(request: NextRequest) {
    try {
        const accessToken = getBearerToken(request);
        if (!accessToken) {
            return NextResponse.json({ error: "Login required before viewing members." }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const organizationId = searchParams.get("organizationId") || "";

        if (!organizationId) {
            return NextResponse.json({ error: "organizationId is required." }, { status: 400 });
        }

        const authClient = createSupabaseAuthClient(accessToken);
        const { data: userResult, error: userError } = await authClient.auth.getUser(accessToken);

        if (userError || !userResult.user) {
            return NextResponse.json({ error: "Invalid or expired login." }, { status: 401 });
        }

        const admin = createSupabaseAdminClient();
        const allowed = await canViewOrganization(admin, organizationId, userResult.user.id);

        if (!allowed) {
            return NextResponse.json({ error: "You do not have access to this organisation." }, { status: 403 });
        }

        const { data: members, error } = await admin
            .from("organization_members")
            .select("id, profile_id, role, is_active, joined_at, profiles(email, full_name, avatar_url), individual_accounts(used_tokens, remaining_tokens)")
            .eq("organization_id", organizationId)
            .eq("is_active", true)
            .order("joined_at", { ascending: true });

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({
            members: (members || []).map((member) => {
                const profile = Array.isArray(member.profiles) ? member.profiles[0] : member.profiles;
                const account = Array.isArray(member.individual_accounts) ? member.individual_accounts[0] : member.individual_accounts;

                return {
                    id: member.id,
                    profileId: member.profile_id,
                    name: profile?.full_name || profile?.email?.split("@")[0] || "Nap user",
                    email: profile?.email || "No email",
                    avatarUrl: profile?.avatar_url || null,
                    role: member.role,
                    isActive: member.is_active,
                    joinedAt: member.joined_at,
                    usedTokens: account?.used_tokens || 0,
                    remainingTokens: account?.remaining_tokens || 0,
                };
            }),
        });
    } catch (error) {
        return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error." }, { status: 500 });
    }
}
