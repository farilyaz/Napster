import { readInstallableMarketplacePlugin } from "@/lib/marketplace/catalog";
import { cliDirectoryItem } from "@/lib/marketplace/cli-protocol";
import { ProxyAuthError } from "@/lib/proxy/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type SupabaseAdmin = ReturnType<typeof createSupabaseAdminClient>;

type CatalogRow = { id: string };
type VersionRow = {
    bundle_object_key: string;
    bundle_sha256: string;
    signature: string;
    signature_key_id: string;
};

export async function readCliPluginDetail(admin: SupabaseAdmin, slug: string) {
    const plugin = readInstallableMarketplacePlugin(slug);
    const { data: catalog, error: catalogError } = await admin
        .from("plugin_catalog")
        .select("id")
        .eq("slug", slug)
        .eq("scope_status", "included")
        .in("certification_status", ["configured", "certified"])
        .maybeSingle<CatalogRow>();
    if (catalogError) throw storageError();
    if (!catalog) throw notFound();

    const { data: version, error: versionError } = await admin
        .from("plugin_versions")
        .select("bundle_object_key, bundle_sha256, signature, signature_key_id")
        .eq("plugin_id", catalog.id)
        .is("deprecated_at", null)
        .order("published_at", { ascending: false })
        .limit(1)
        .maybeSingle<VersionRow>();
    if (versionError) throw storageError();
    if (!version?.bundle_object_key) throw bundleUnavailable();

    const item = cliDirectoryItem(plugin);
    return {
        ...item,
        release: {
            ...item.release,
            bundle_download_url: `https://nap-code.com/v1/marketplace/plugins/${encodeURIComponent(slug)}/bundle`,
            bundle_sha256: version.bundle_sha256,
            bundle_signature: version.signature,
            signature_key_id: version.signature_key_id,
        },
    };
}

function notFound() {
    return new ProxyAuthError(404, "plugin_not_found", "Plugin is not available.");
}

function bundleUnavailable() {
    return new ProxyAuthError(503, "plugin_bundle_unavailable", "Plugin bundle is not available.");
}

function storageError() {
    return new ProxyAuthError(503, "marketplace_storage_unavailable", "Nap marketplace storage is unavailable.");
}
