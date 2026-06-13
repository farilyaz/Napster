import rawScope from "@/data/nap-marketplace-scope.json";

export type PluginScopeStatus = "included" | "excluded";
export type PluginIntegrationType = "hosted_connector" | "local_skills" | "excluded";

export type PluginScopeEntry = {
    plugin: string;
    category: string;
    status: PluginScopeStatus;
    integrationType: PluginIntegrationType;
    reason: string;
};

type ScopeRegistry = {
    schemaVersion: number;
    expectedCounts: {
        total: number;
        included: number;
        excluded: number;
    };
    plugins: PluginScopeEntry[];
};

const registry = validateScopeRegistry(rawScope);
const entriesByName = new Map(registry.plugins.map((entry) => [entry.plugin, entry]));

export function marketplaceScope() {
    return registry;
}

export function includedPluginScopeEntries() {
    return registry.plugins.filter((entry) => entry.status === "included");
}

export function excludedPluginScopeEntries() {
    return registry.plugins.filter((entry) => entry.status === "excluded");
}

export function hostedConnectorScopeEntries() {
    return registry.plugins.filter((entry) => entry.integrationType === "hosted_connector");
}

export function localSkillScopeEntries() {
    return registry.plugins.filter((entry) => entry.integrationType === "local_skills");
}

export function pluginScopeEntry(pluginName: string) {
    return entriesByName.get(pluginName);
}

export function isIncludedPlugin(pluginName: string) {
    return pluginScopeEntry(pluginName)?.status === "included";
}

export function assertIncludedPlugin(pluginName: string) {
    const entry = pluginScopeEntry(pluginName);
    if (!entry || entry.status !== "included") {
        throw new MarketplaceScopeError(pluginName);
    }
    return entry;
}

export class MarketplaceScopeError extends Error {
    readonly code = "plugin_not_found";
    readonly status = 404;

    constructor(pluginName: string) {
        super(`Plugin ${pluginName} is not available in the Nap marketplace.`);
    }
}

function validateScopeRegistry(value: unknown): ScopeRegistry {
    if (!value || typeof value !== "object") {
        throw new Error("Nap marketplace scope must be an object.");
    }
    const candidate = value as ScopeRegistry;
    if (candidate.schemaVersion !== 1 || !Array.isArray(candidate.plugins)) {
        throw new Error("Unsupported Nap marketplace scope schema.");
    }

    const names = new Set<string>();
    let included = 0;
    let excluded = 0;
    for (const entry of candidate.plugins) {
        if (!entry || typeof entry.plugin !== "string" || entry.plugin.trim() === "") {
            throw new Error("Nap marketplace scope contains an invalid plugin name.");
        }
        if (entry.status !== "included" && entry.status !== "excluded") {
            throw new Error(`Nap marketplace scope contains an invalid status for ${entry.plugin}.`);
        }
        const expectedIntegrationType = entry.status === "excluded"
            ? "excluded"
            : entry.integrationType;
        if (
            expectedIntegrationType !== "excluded" &&
            expectedIntegrationType !== "hosted_connector" &&
            expectedIntegrationType !== "local_skills"
        ) {
            throw new Error(`Nap marketplace scope contains an invalid integration type for ${entry.plugin}.`);
        }
        if (entry.status === "excluded" && entry.integrationType !== "excluded") {
            throw new Error(`Excluded plugin ${entry.plugin} cannot expose an integration type.`);
        }
        if (entry.status === "included" && entry.integrationType === "excluded") {
            throw new Error(`Included plugin ${entry.plugin} must expose an integration type.`);
        }
        if (names.has(entry.plugin)) {
            throw new Error(`Nap marketplace scope contains duplicate plugin ${entry.plugin}.`);
        }
        names.add(entry.plugin);
        if (entry.status === "included") included += 1;
        else excluded += 1;
    }

    const expected = candidate.expectedCounts;
    if (
        !expected ||
        names.size !== expected.total ||
        included !== expected.included ||
        excluded !== expected.excluded
    ) {
        throw new Error("Nap marketplace scope counts do not match the registry.");
    }
    return candidate;
}
