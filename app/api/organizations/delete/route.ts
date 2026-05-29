import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { canManageOrganization, getAuthenticatedProfile } from "../_utils";
import { NextRequest, NextResponse } from "next/server";

type DeleteOrganizationBody = {
    organizationId?: string;
    confirmationName?: string;
};

export async function POST(request: NextRequest) {
    try {
        const { user, profileId, error: authError } = await getAuthenticatedProfile(request);
        if (!user || !profileId) {
            return NextResponse.json({ error: authError || "Login required." }, { status: 401 });
        }

        const body = (await request.json()) as DeleteOrganizationBody;
        const organizationId = body.organizationId || "";
        const confirmationName = body.confirmationName?.trim() || "";

        if (!organizationId) {
            return NextResponse.json({ error: "organizationId is required." }, { status: 400 });
        }

        const admin = createSupabaseAdminClient();
        const allowed = await canManageOrganization(admin, organizationId, profileId);

        if (!allowed) {
            return NextResponse.json({ error: "You need owner or admin access to delete this organisation." }, { status: 403 });
        }

        const { data: organization, error: organizationError } = await admin
            .from("organizations")
            .select("id, name")
            .eq("id", organizationId)
            .maybeSingle();

        if (organizationError || !organization) {
            return NextResponse.json({ error: organizationError?.message || "Organisation not found." }, { status: 404 });
        }

        if (confirmationName !== organization.name) {
            return NextResponse.json({ error: "Type the organisation name exactly to confirm deletion." }, { status: 400 });
        }

        await admin
            .from("audit_logs")
            .insert({
                actor_profile_id: profileId,
                organization_id: organizationId,
                action: "organization_delete_requested",
                target_table: "organizations",
                target_id: organizationId,
                metadata: { organizationName: organization.name },
            });

        const { error: deleteError } = await admin
            .from("organizations")
            .delete()
            .eq("id", organizationId);

        if (deleteError) {
            return NextResponse.json({ error: deleteError.message }, { status: 500 });
        }

        return NextResponse.json({ ok: true });
    } catch (error) {
        return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error." }, { status: 500 });
    }
}
