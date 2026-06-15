import {
    isPluginCertified,
    pluginCertification,
    type CertificationStatus,
} from "@/lib/marketplace/certification";
import {
    assertIncludedPlugin,
    includedPluginScopeEntries,
    type PluginScopeEntry,
} from "@/lib/marketplace/scope";
import { sourceCatalogPlugin, type SourceCatalogPlugin } from "@/lib/marketplace/source-catalog";

export type MarketplacePluginSummary = {
    slug: string;
    version: string;
    displayName: string;
    description: string;
    category: string;
    keywords: string[];
    installationPolicy: string;
    authenticationPolicy: string;
    connectorIds: string[];
    surfaces: SourceCatalogPlugin["surfaces"];
    interface: SourceCatalogPlugin["interface"];
    certificationStatus: CertificationStatus;
    installable: boolean;
    integrationType: "hosted_connector" | "official_mcp" | "local_skills";
};

export function listCertifiedMarketplacePlugins(): MarketplacePluginSummary[] {
    return includedPluginScopeEntries()
        .filter((entry) => isPluginCertified(entry.plugin))
        .map(toMarketplaceSummary)
        .sort((left, right) => left.slug.localeCompare(right.slug));
}

export function listMarketplacePlugins(): MarketplacePluginSummary[] {
    return includedPluginScopeEntries()
        .map(toMarketplaceSummary)
        .sort((left, right) => left.slug.localeCompare(right.slug));
}

export function readMarketplacePlugin(pluginName: string): MarketplacePluginSummary {
    return toMarketplaceSummary(assertIncludedPlugin(pluginName));
}

export function readCertifiedMarketplacePlugin(pluginName: string): MarketplacePluginSummary {
    const entry = assertIncludedPlugin(pluginName);
    if (!isPluginCertified(pluginName)) {
        throw new UncertifiedPluginError(pluginName);
    }
    return toMarketplaceSummary(entry);
}

export function readInstallableMarketplacePlugin(pluginName: string): MarketplacePluginSummary {
    const plugin = readMarketplacePlugin(pluginName);
    if (!plugin.installable) throw new UncertifiedPluginError(pluginName);
    return plugin;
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
    if (!certification) {
        throw new UncertifiedPluginError(entry.plugin);
    }
    const source = sourceCatalogPlugin(entry.plugin);
    if (!source) {
        throw new UncertifiedPluginError(entry.plugin);
    }
    return {
        slug: source.slug,
        version: source.version,
        displayName: source.displayName,
        description: source.description,
        category: source.category,
        keywords: source.keywords,
        installationPolicy: source.installationPolicy,
        authenticationPolicy: source.authenticationPolicy,
        connectorIds: source.connectorIds,
        surfaces: source.surfaces,
        interface: source.interface,
        certificationStatus: certification.status,
        installable: certification.status === "certified"
            || (
                certification.status === "configured"
                && certification.integrationType === "hosted_connector"
            ),
        integrationType: certification.integrationType,
    };
}
