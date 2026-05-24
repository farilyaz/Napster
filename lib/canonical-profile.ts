import type { createSupabaseAdminClient } from "@/lib/supabase/admin";

function isMissingCanonicalFunction(error: { message?: string; code?: string } | null) {
    if (!error) return false;
    return error.code === "PGRST202" || /merge_profiles_for_email|schema cache|function/i.test(error.message || "");
}

export async function resolveCanonicalProfileId(admin: ReturnType<typeof createSupabaseAdminClient>, profileId: string) {
    const { data } = await admin
        .from("profiles")
        .select("id, canonical_profile_id")
        .eq("id", profileId)
        .maybeSingle();

    return data?.canonical_profile_id || data?.id || profileId;
}

export async function mergeProfilesForEmail(admin: ReturnType<typeof createSupabaseAdminClient>, profileId: string, email?: string | null) {
    const { data, error } = await admin
        .rpc("merge_profiles_for_email", {
            login_profile_id: profileId,
            raw_email: email || "",
        });

    if (!error) {
        return ((data as string | null) || profileId);
    }

    if (isMissingCanonicalFunction(error)) {
        return resolveCanonicalProfileId(admin, profileId);
    }

    throw new Error(error.message);
}
