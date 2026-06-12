import { getAuthenticatedProfile } from "@/app/api/organizations/_utils";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
    try {
        const { profileId, error: authError } = await getAuthenticatedProfile(request);
        if (!profileId) {
            return NextResponse.json({ error: authError || "Login required." }, { status: 401 });
        }

        const admin = createSupabaseAdminClient();
        const usageStart = new Date();
        usageStart.setDate(usageStart.getDate() - 180);

        const { data, error } = await admin
            .from("usage_events")
            .select("id, public_model_slug, model_name, input_tokens, output_tokens, cached_tokens, billable_tokens, exact_total_tokens, cost_cents, billable_cost_cents, status, created_at")
            .eq("profile_id", profileId)
            .gte("created_at", usageStart.toISOString())
            .order("created_at", { ascending: false })
            .limit(200);

        if (error) {
            return NextResponse.json({ error: error.message || "Could not load usage events." }, { status: 500 });
        }

        return NextResponse.json({ usageEvents: data || [] });
    } catch (error) {
        return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error." }, { status: 500 });
    }
}
