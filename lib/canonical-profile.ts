import type { createSupabaseAdminClient } from "@/lib/supabase/admin";

type CanonicalProfileError = {
    code?: string;
    details?: string;
    hint?: string;
    message?: string;
} | null | undefined;

function getErrorText(error: CanonicalProfileError) {
    return [error?.message, error?.details, error?.hint].filter(Boolean).join(" ");
}

export function isMissingCanonicalProfileFeature(error: CanonicalProfileError) {
    if (!error) return false;
    return (
        error.code === "PGRST202" ||
        error.code === "42703" ||
        /merge_profiles_for_email|canonical_profile_id|schema cache|function|column/i.test(getErrorText(error))
    );
}

export async function resolveCanonicalProfileId(admin: ReturnType<typeof createSupabaseAdminClient>, profileId: string) {
    const { data, error } = await admin
        .from("profiles")
        .select("id, canonical_profile_id")
        .eq("id", profileId)
        .maybeSingle();

    if (error) {
        if (isMissingCanonicalProfileFeature(error)) {
            const { data: basicProfile } = await admin
                .from("profiles")
                .select("id")
                .eq("id", profileId)
                .maybeSingle();

            return basicProfile?.id || profileId;
        }

        throw new Error(error.message);
    }

    return data?.canonical_profile_id || data?.id || profileId;
}

export async function mergeProfilesForEmail(admin: ReturnType<typeof createSupabaseAdminClient>, profileId: string, email?: string | null) {
    try {
        const { data, error } = await admin
            .rpc("merge_profiles_for_email", {
                login_profile_id: profileId,
                raw_email: email || "",
            });

        if (!error) {
            return ((data as string | null) || profileId);
        }

        if (isMissingCanonicalProfileFeature(error)) {
            return resolveCanonicalProfileId(admin, profileId);
        }

        throw new Error(error.message);
    } catch (error) {
        if (isMissingCanonicalProfileFeature(error instanceof Error ? { message: error.message } : null)) {
            return resolveCanonicalProfileId(admin, profileId);
        }

        throw error;
    }
}
