import type { MarketplacePluginSummary } from "@/lib/marketplace/catalog";
import { ProxyAuthError } from "@/lib/proxy/auth";

export type CliPluginOperation =
    | { kind: "list" }
    | { kind: "installed" }
    | { kind: "detail"; plugin: string }
    | { kind: "skill"; plugin: string; skill: string }
    | { kind: "install"; plugin: string }
    | { kind: "uninstall"; plugin: string };

const SEGMENT = /^[A-Za-z0-9_.:@~-]+$/;

export function parseCliPluginOperation(method: string, pathParts: string[]): CliPluginOperation {
    const normalizedMethod = method.toUpperCase();
    const parts = pathParts
        .flatMap((part) => decodeURIComponent(part).split("/"))
        .map(normalizeSegment)
        .filter(Boolean);

    if (normalizedMethod === "GET" && matches(parts, ["ps", "plugins", "list"])) {
        return { kind: "list" };
    }
    if (normalizedMethod === "GET" && matches(parts, ["ps", "plugins", "installed"])) {
        return { kind: "installed" };
    }
    if (normalizedMethod === "GET" && parts.length === 3 && matches(parts.slice(0, 2), ["ps", "plugins"])) {
        return { kind: "detail", plugin: validIdentifier(parts[2]) };
    }
    if (
        normalizedMethod === "GET"
        && parts.length === 5
        && matches(parts.slice(0, 2), ["ps", "plugins"])
        && parts[3] === "skills"
    ) {
        return {
            kind: "skill",
            plugin: validIdentifier(parts[2]),
            skill: validIdentifier(parts[4]),
        };
    }
    if (
        normalizedMethod === "POST"
        && parts.length === 4
        && matches(parts.slice(0, 2), ["ps", "plugins"])
        && parts[3] === "install"
    ) {
        return { kind: "install", plugin: validIdentifier(parts[2]) };
    }
    if (
        normalizedMethod === "POST"
        && parts.length === 3
        && parts[0] === "plugins"
        && parts[2] === "uninstall"
    ) {
        return { kind: "uninstall", plugin: validIdentifier(parts[1]) };
    }

    throw unavailable();
}

export function cliDirectoryItem(plugin: MarketplacePluginSummary) {
    return {
        id: plugin.slug,
        name: plugin.slug,
        scope: "GLOBAL",
        installation_policy: plugin.installationPolicy,
        authentication_policy: plugin.authenticationPolicy,
        status: plugin.installable ? "AVAILABLE" : "PENDING_PROVIDER_SETUP",
        certification_status: plugin.certificationStatus,
        installable: plugin.installable,
        release: {
            version: plugin.version,
            display_name: plugin.displayName,
            description: plugin.description,
            app_ids: plugin.connectorIds,
            keywords: plugin.keywords,
            skills: [],
            interface: {
                short_description: plugin.interface.shortDescription,
                long_description: plugin.interface.longDescription,
                developer_name: "Nap",
                category: plugin.category,
                capabilities: plugin.interface.capabilities,
                website_url: plugin.interface.websiteURL,
                privacy_policy_url: plugin.interface.privacyPolicyURL,
                terms_of_service_url: plugin.interface.termsOfServiceURL,
                brand_color: plugin.interface.brandColor,
                default_prompt: plugin.interface.defaultPrompt,
                composer_icon_url: null,
                logo_url: null,
                screenshot_urls: [],
            },
        },
    };
}

function matches(actual: string[], expected: string[]) {
    return actual.length === expected.length && actual.every((value, index) => value === expected[index]);
}

function normalizeSegment(value: string) {
    return value.trim().replace(/^\/+|\/+$/g, "");
}

function validIdentifier(value: string) {
    if (!SEGMENT.test(value)) throw unavailable();
    return value;
}

function unavailable() {
    return new ProxyAuthError(404, "plugin_route_unavailable", "Plugin route is not available.");
}
