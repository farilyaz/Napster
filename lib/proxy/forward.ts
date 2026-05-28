import { ProxyAuthError } from "@/lib/proxy/auth";

const HOP_BY_HOP_HEADERS = new Set([
    "connection",
    "content-encoding",
    "content-length",
    "keep-alive",
    "proxy-authenticate",
    "proxy-authorization",
    "te",
    "trailer",
    "transfer-encoding",
    "upgrade",
]);

export type UpstreamProxyConfig = {
    baseUrlEnv: string;
    bearerTokenEnv: string;
    unavailableCode: string;
    unavailableMessage: string;
};

export function configuredUpstream(config: UpstreamProxyConfig) {
    const baseUrl = process.env[config.baseUrlEnv]?.trim();
    const bearerToken = process.env[config.bearerTokenEnv]?.trim();
    if (!baseUrl || !bearerToken) {
        throw new ProxyAuthError(503, config.unavailableCode, config.unavailableMessage);
    }
    return { baseUrl: baseUrl.replace(/\/+$/, ""), bearerToken };
}

export function upstreamConfigPresent(config: UpstreamProxyConfig) {
    return Boolean(process.env[config.baseUrlEnv]?.trim() && process.env[config.bearerTokenEnv]?.trim());
}

export function upstreamUrl(baseUrl: string, pathParts: string[], search: string) {
    const path = pathParts
        .map((part) => part.trim().replace(/^\/+|\/+$/g, ""))
        .filter(Boolean)
        .join("/");
    return `${baseUrl}${path ? `/${path}` : ""}${search}`;
}

export function upstreamRequestHeaders(request: Request, bearerToken: string, extraAllowedHeaders: string[] = []) {
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${bearerToken}`);

    for (const name of [
        "accept",
        "content-type",
        "mcp-session-id",
        "last-event-id",
        "x-product-sku",
        ...extraAllowedHeaders,
    ]) {
        const value = request.headers.get(name);
        if (value) headers.set(name, value);
    }
    return headers;
}

export function proxyResponseHeaders(upstreamHeaders: Headers, proxyName: string) {
    const headers = new Headers();
    for (const [name, value] of upstreamHeaders.entries()) {
        if (HOP_BY_HOP_HEADERS.has(name.toLowerCase())) continue;
        headers.set(name, value);
    }
    headers.set("Cache-Control", "no-store");
    headers.set("X-Nap-Proxy", proxyName);
    return headers;
}

export async function forwardToUpstream(
    request: Request,
    url: string,
    bearerToken: string,
    proxyName: string,
    extraAllowedHeaders: string[] = []
) {
    const method = request.method.toUpperCase();
    const upstream = await fetch(url, {
        method,
        headers: upstreamRequestHeaders(request, bearerToken, extraAllowedHeaders),
        body: method === "GET" || method === "HEAD" ? undefined : request.body,
        duplex: method === "GET" || method === "HEAD" ? undefined : "half",
    } as RequestInit);

    return new Response(upstream.body, {
        status: upstream.status,
        statusText: upstream.statusText,
        headers: proxyResponseHeaders(upstream.headers, proxyName),
    });
}
