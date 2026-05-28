import { type UpstreamProxyConfig, upstreamConfigPresent } from "@/lib/proxy/forward";

export const MCP_UPSTREAM: UpstreamProxyConfig = {
    baseUrlEnv: "NAP_APPS_MCP_UPSTREAM_URL",
    bearerTokenEnv: "NAP_APPS_MCP_UPSTREAM_BEARER_TOKEN",
    unavailableCode: "mcp_proxy_unavailable",
    unavailableMessage: "Hosted MCP apps are not configured.",
};

export const PLUGIN_UPSTREAM: UpstreamProxyConfig = {
    baseUrlEnv: "NAP_PLUGIN_CATALOG_UPSTREAM_URL",
    bearerTokenEnv: "NAP_PLUGIN_CATALOG_UPSTREAM_BEARER_TOKEN",
    unavailableCode: "plugin_proxy_unavailable",
    unavailableMessage: "Hosted plugin catalog is not configured.",
};

export function hostedToolsConfigStatus() {
    return {
        mcpAppsConfigured: upstreamConfigPresent(MCP_UPSTREAM),
        pluginCatalogConfigured: upstreamConfigPresent(PLUGIN_UPSTREAM),
    };
}
