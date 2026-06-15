import rawProviders from "@/data/hosted-connectors.json";

export type HostedProviderDefinition = {
    plugin: string;
    authorizationUrl: string;
    tokenUrl: string;
    revocationUrl: string | null;
    identityUrl: string;
    identityIdField: string;
    identityDisplayNameField: string | null;
    identityMethod?: "GET" | "POST";
    identityBody?: string;
    identityRootField?: string;
    identityHeaders?: Record<string, string>;
    scopes: string[];
    extraAuthorizationParams?: Record<string, string>;
    scopeSeparator?: " " | ",";
    tokenClientAuth?: "client_secret_post" | "client_secret_basic";
};

const providers = validateProviders(rawProviders);
const providersByPlugin = new Map(providers.map((provider) => [provider.plugin, provider]));

export function hostedProviderDefinition(plugin: string) {
    return providersByPlugin.get(plugin) || null;
}

export function hostedProviderDefinitions() {
    return providers;
}

function validateProviders(value: unknown): HostedProviderDefinition[] {
    const registry = value as { schemaVersion?: unknown; providers?: unknown };
    if (registry?.schemaVersion !== 1 || !Array.isArray(registry.providers)) {
        throw new Error("Unsupported hosted provider registry.");
    }
    const seen = new Set<string>();
    for (const provider of registry.providers as HostedProviderDefinition[]) {
        if (seen.has(provider.plugin)) throw new Error(`Duplicate hosted provider ${provider.plugin}.`);
        seen.add(provider.plugin);
        for (const endpoint of [provider.authorizationUrl, provider.tokenUrl, provider.identityUrl]) {
            if (new URL(endpoint).protocol !== "https:") {
                throw new Error(`Hosted provider ${provider.plugin} has an unsafe endpoint.`);
            }
        }
    }
    return [...(registry.providers as HostedProviderDefinition[])]
        .sort((left, right) => left.plugin.localeCompare(right.plugin));
}
