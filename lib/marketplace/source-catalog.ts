import catalogJson from "@/data/plugin-catalog.json";
import { includedPluginScopeEntries } from "@/lib/marketplace/scope";

export type SourceCatalogPlugin = (typeof catalogJson.plugins)[number];

export function sourceCatalogPlugins(): SourceCatalogPlugin[] {
    validateSourceCatalog();
    return catalogJson.plugins;
}

export function sourceCatalogPlugin(slug: string): SourceCatalogPlugin | null {
    return sourceCatalogPlugins().find((plugin) => plugin.slug === slug) || null;
}

export function validateSourceCatalog() {
    if (catalogJson.schemaVersion !== 1) {
        throw new SourceCatalogError("Unsupported plugin catalog schema version.");
    }

    const approvedEntries = includedPluginScopeEntries();
    const approved = new Map(approvedEntries.map((entry) => [entry.plugin, entry]));
    const seen = new Set<string>();
    for (const plugin of catalogJson.plugins) {
        const scopeEntry = approved.get(plugin.slug);
        if (!scopeEntry) {
            throw new SourceCatalogError(`Catalog contains unapproved plugin ${plugin.slug}.`);
        }
        if (plugin.integrationType !== scopeEntry.integrationType) {
            throw new SourceCatalogError(`Catalog integration type does not match scope for ${plugin.slug}.`);
        }
        if (seen.has(plugin.slug)) {
            throw new SourceCatalogError(`Catalog contains duplicate plugin ${plugin.slug}.`);
        }
        if (plugin.connectorIds.some((id) => id.startsWith("connector_") || id.startsWith("asdk_app_"))) {
            throw new SourceCatalogError(`Catalog contains an upstream connector id for ${plugin.slug}.`);
        }
        seen.add(plugin.slug);
    }

    if (seen.size !== approved.size || [...approved.keys()].some((slug) => !seen.has(slug))) {
        throw new SourceCatalogError("Catalog does not exactly match the approved plugin scope.");
    }
}

export class SourceCatalogError extends Error {}
