import { ProxyAuthError } from "@/lib/proxy/auth";

const PLUGIN_ID = "[A-Za-z0-9_.:@-]+";
const SKILL_NAME = "[A-Za-z0-9_.:@-]+";

const ALLOWED_PLUGIN_ROUTES = [
    { method: "GET", pattern: new RegExp("^ps/plugins/list$") },
    { method: "GET", pattern: new RegExp("^ps/plugins/installed$") },
    { method: "GET", pattern: new RegExp(`^ps/plugins/${PLUGIN_ID}$`) },
    { method: "GET", pattern: new RegExp(`^ps/plugins/${PLUGIN_ID}/skills/${SKILL_NAME}$`) },
    { method: "POST", pattern: new RegExp(`^ps/plugins/${PLUGIN_ID}/install$`) },
    { method: "POST", pattern: new RegExp(`^plugins/${PLUGIN_ID}/uninstall$`) },
    { method: "GET", pattern: new RegExp("^ps/plugins/workspace/shared$") },
    { method: "GET", pattern: new RegExp("^ps/plugins/workspace/created$") },
    { method: "POST", pattern: new RegExp("^public/plugins/workspace/upload-url$") },
    { method: "GET", pattern: new RegExp(`^public/plugins/workspace/${PLUGIN_ID}$`) },
    { method: "POST", pattern: new RegExp("^ps/plugins/workspace/created$") },
    { method: "POST", pattern: new RegExp(`^ps/plugins/${PLUGIN_ID}/shares$`) },
];

export function assertAllowedPluginProxyPath(method: string, pathParts: string[]) {
    const normalizedMethod = method.toUpperCase();
    const path = normalizePluginPath(pathParts);
    const allowed = ALLOWED_PLUGIN_ROUTES.some((route) => {
        return route.method === normalizedMethod && route.pattern.test(path);
    });
    if (!allowed) {
        throw new ProxyAuthError(404, "plugin_proxy_unavailable", "Plugin proxy path is not available.");
    }
    return path;
}

export function normalizePluginPath(pathParts: string[]) {
    return pathParts
        .map((part) => decodeURIComponent(part).trim().replace(/^\/+|\/+$/g, ""))
        .filter(Boolean)
        .join("/");
}
