import type { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function resolveCanonicalProfileId(admin: ReturnType<typeof createSupabaseAdminClient>, profileId: string) {
    const { data } = await admin
        .from("profiles")
        .select("id, canonical_profile_id")
        .eq("id", profileId)
        .maybeSingle();

    return data?.canonical_profile_id || data?.id || profileId;
}
