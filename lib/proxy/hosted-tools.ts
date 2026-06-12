import type { UpstreamProxyConfig } from "@/lib/proxy/forward";

export const PLUGIN_UPSTREAM: UpstreamProxyConfig = {
    baseUrlEnv: "NAP_PLUGIN_CATALOG_UPSTREAM_URL",
    bearerTokenEnv: "NAP_PLUGIN_CATALOG_UPSTREAM_BEARER_TOKEN",
    unavailableCode: "plugin_proxy_unavailable",
    unavailableMessage: "Hosted plugin catalog is not configured.",
};

export function hostedToolsConfigStatus() {
    return {
        mcpAppsConfigured: true,
        pluginCatalogConfigured: true,
    };
}
