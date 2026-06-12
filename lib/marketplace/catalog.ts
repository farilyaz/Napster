import { isPluginCertified, pluginCertification } from "@/lib/marketplace/certification";
import {
    assertIncludedPlugin,
    includedPluginScopeEntries,
    type PluginScopeEntry,
} from "@/lib/marketplace/scope";

export type MarketplacePluginSummary = {
    slug: string;
    category: string;
    certificationStatus: "certified";
    integrationType: "hosted_connector" | "official_mcp" | "local_skills";
};

export function listCertifiedMarketplacePlugins(): MarketplacePluginSummary[] {
    return includedPluginScopeEntries()
        .filter((entry) => isPluginCertified(entry.plugin))
        .map(toMarketplaceSummary)
        .sort((left, right) => left.slug.localeCompare(right.slug));
}

export function readCertifiedMarketplacePlugin(pluginName: string): MarketplacePluginSummary {
    const entry = assertIncludedPlugin(pluginName);
    if (!isPluginCertified(pluginName)) {
        throw new UncertifiedPluginError(pluginName);
    }
    return toMarketplaceSummary(entry);
}

export class UncertifiedPluginError extends Error {
    readonly code = "plugin_not_found";
    readonly status = 404;

    constructor(pluginName: string) {
        super(`Plugin ${pluginName} is not available in the Nap marketplace.`);
    }
}

function toMarketplaceSummary(entry: PluginScopeEntry): MarketplacePluginSummary {
    const certification = pluginCertification(entry.plugin);
    if (!certification || certification.status !== "certified") {
        throw new UncertifiedPluginError(entry.plugin);
    }
    return {
        slug: entry.plugin,
        category: entry.category,
        certificationStatus: "certified",
        integrationType: certification.integrationType,
    };
}
