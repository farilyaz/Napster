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

    const approved = new Set(includedPluginScopeEntries().map((entry) => entry.plugin));
    const seen = new Set<string>();
    for (const plugin of catalogJson.plugins) {
        if (!approved.has(plugin.slug)) {
            throw new SourceCatalogError(`Catalog contains unapproved plugin ${plugin.slug}.`);
        }
        if (seen.has(plugin.slug)) {
            throw new SourceCatalogError(`Catalog contains duplicate plugin ${plugin.slug}.`);
        }
        if (plugin.connectorIds.some((id) => id.startsWith("connector_") || id.startsWith("asdk_app_"))) {
            throw new SourceCatalogError(`Catalog contains an upstream connector id for ${plugin.slug}.`);
        }
        seen.add(plugin.slug);
    }

    if (seen.size !== approved.size || [...approved].some((slug) => !seen.has(slug))) {
        throw new SourceCatalogError("Catalog does not exactly match the approved plugin scope.");
    }
}

export class SourceCatalogError extends Error {}
