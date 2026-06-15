import { readInstallableMarketplacePlugin } from "@/lib/marketplace/catalog";
import { cliDirectoryItem } from "@/lib/marketplace/cli-protocol";
import { ProxyAuthError, type ProxyAuthContext } from "@/lib/proxy/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type SupabaseAdmin = ReturnType<typeof createSupabaseAdminClient>;

type InstallationJoinRow = {
    enabled: boolean;
    plugin_catalog: { slug: string } | { slug: string }[];
};

export async function listCliPluginInstallations(
    admin: SupabaseAdmin,
    context: ProxyAuthContext
) {
    const { data, error } = await admin
        .from("plugin_installations")
        .select("enabled, plugin_catalog!inner(slug)")
        .eq("profile_id", context.profileId)
        .is("uninstalled_at", null);

    if (error) throw storageError();

    return ((data || []) as InstallationJoinRow[]).flatMap((installation) => {
        const relation = installation.plugin_catalog;
        const slug = Array.isArray(relation) ? relation[0]?.slug : relation?.slug;
        if (!slug) return [];

        try {
            return [{
                ...cliDirectoryItem(readInstallableMarketplacePlugin(slug)),
                enabled: installation.enabled,
                disabled_skill_names: [],
            }];
        } catch {
            return [];
        }
    });
}

export async function installCliPlugin(
    admin: SupabaseAdmin,
    context: ProxyAuthContext,
    slug: string
) {
    readInstallableMarketplacePlugin(slug);
    const { data, error } = await admin.rpc("install_marketplace_plugin", {
        p_profile_id: context.profileId,
        p_plugin_slug: slug,
    });
    if (error) throw mutationError(error.message);

    const result = mutationResult(data);
    return { id: result.plugin_slug, enabled: result.enabled };
}

export async function uninstallCliPlugin(
    admin: SupabaseAdmin,
    context: ProxyAuthContext,
    slug: string
) {
    const { data, error } = await admin.rpc("uninstall_marketplace_plugin", {
        p_profile_id: context.profileId,
        p_plugin_slug: slug,
    });
    if (error) throw mutationError(error.message);

    const result = mutationResult(data);
    return { id: result.plugin_slug, enabled: result.enabled };
}

function mutationResult(data: unknown) {
    const row = Array.isArray(data) ? data[0] : null;
    if (!row || typeof row.plugin_slug !== "string" || typeof row.enabled !== "boolean") {
        throw storageError();
    }
    return row as { plugin_slug: string; enabled: boolean };
}

function mutationError(message: string) {
    if (message.includes("plugin_not_found")) {
        return new ProxyAuthError(404, "plugin_not_found", "Plugin is not available.");
    }
    if (message.includes("plugin_bundle_unavailable")) {
        return new ProxyAuthError(503, "plugin_bundle_unavailable", "Plugin bundle is not available.");
    }
    if (message.includes("plugin_installation_not_found")) {
        return new ProxyAuthError(404, "plugin_installation_not_found", "Plugin is not installed.");
    }
    return storageError();
}

function storageError() {
    return new ProxyAuthError(503, "marketplace_storage_unavailable", "Nap marketplace storage is unavailable.");
}
