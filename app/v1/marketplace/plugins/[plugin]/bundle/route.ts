import { assertIncludedPlugin } from "@/lib/marketplace/scope";
import { marketplaceErrorResponse } from "@/lib/marketplace/http";
import { readR2Object } from "@/lib/marketplace/r2";
import { assertHostedProxyAccess } from "@/lib/proxy/access";
import { authenticateProxyRequest, ProxyAuthError, readBearerToken } from "@/lib/proxy/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type BundleRow = {
    bundle_object_key: string;
    bundle_sha256: string;
    signature: string;
    signature_key_id: string;
};

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ plugin: string }> }
) {
    try {
        if (!readBearerToken(request)) {
            throw new ProxyAuthError(401, "missing_authorization", "Login required.");
        }
        const admin = createSupabaseAdminClient();
        const context = await authenticateProxyRequest(request, admin);
        await assertHostedProxyAccess(admin, context);
        const { plugin } = await params;
        assertIncludedPlugin(plugin);

        const { data, error } = await admin
            .from("plugin_versions")
            .select("bundle_object_key, bundle_sha256, signature, signature_key_id, plugin_catalog!inner(slug, scope_status, certification_status)")
            .eq("plugin_catalog.slug", plugin)
            .eq("plugin_catalog.scope_status", "included")
            .eq("plugin_catalog.certification_status", "certified")
            .is("deprecated_at", null)
            .order("published_at", { ascending: false })
            .limit(1)
            .maybeSingle<BundleRow>();
        if (error) throw new ProxyAuthError(503, "marketplace_storage_unavailable", "Nap marketplace storage is unavailable.");
        if (!data?.bundle_object_key) throw new ProxyAuthError(404, "plugin_bundle_not_found", "Plugin bundle is not available.");

        const object = await readR2Object(data.bundle_object_key);
        return new Response(object.body, {
            status: 200,
            headers: {
                "Cache-Control": "private, no-store",
                "Content-Type": object.headers.get("content-type") || "application/octet-stream",
                "X-Nap-Bundle-SHA256": data.bundle_sha256,
                "X-Nap-Bundle-Signature": data.signature,
                "X-Nap-Signature-Key-Id": data.signature_key_id,
            },
        });
    } catch (error) {
        return marketplaceErrorResponse(error);
    }
}
