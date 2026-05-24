import { createSupabaseAdminClient, createSupabaseAuthClient } from "@/lib/supabase/admin";
import { resolveCanonicalProfileId } from "@/lib/canonical-profile";
import type { NextRequest } from "next/server";

export type OrganizationRole = "owner" | "admin" | "billing" | "member" | "viewer";

export function getBearerToken(request: NextRequest) {
    const header = request.headers.get("authorization") || "";
    const [scheme, token] = header.split(" ");
    return scheme?.toLowerCase() === "bearer" ? token : null;
}

export async function getAuthenticatedUser(request: NextRequest) {
    const accessToken = getBearerToken(request);
    if (!accessToken) return { accessToken: null, user: null, error: "Login required." };

    const authClient = createSupabaseAuthClient(accessToken);
    const { data, error } = await authClient.auth.getUser(accessToken);

    if (error || !data.user) {
        return { accessToken, user: null, error: "Invalid or expired login." };
    }

    return { accessToken, user: data.user, error: null };
}

export async function getAuthenticatedProfile(request: NextRequest) {
    const result = await getAuthenticatedUser(request);
    if (!result.user) return { ...result, profileId: null };

    const admin = createSupabaseAdminClient();
    const profileId = await resolveCanonicalProfileId(admin, result.user.id);

    return { ...result, profileId };
}

export async function canViewOrganization(admin: ReturnType<typeof createSupabaseAdminClient>, organizationId: string, profileId: string) {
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

export async function canManageOrganization(admin: ReturnType<typeof createSupabaseAdminClient>, organizationId: string, profileId: string) {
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

export async function canBillOrganization(admin: ReturnType<typeof createSupabaseAdminClient>, organizationId: string, profileId: string) {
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
        .in("role", ["owner", "admin", "billing"])
        .maybeSingle();

    return Boolean(membership);
}

export function normalizeRole(role?: string | null): OrganizationRole {
    if (role === "owner" || role === "admin" || role === "billing" || role === "viewer") return role;
    return "member";
}
