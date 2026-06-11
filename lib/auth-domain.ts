const canonicalCliAuthOrigin = "https://www.nap-code.com";

export const publicSiteUrl = (process.env.NEXT_PUBLIC_SITE_URL || canonicalCliAuthOrigin)
    .trim()
    .replace(/\/$/, "");
export const cliAuthIssuer = canonicalCliAuthOrigin;
export const legacyCliAuthIssuers: string[] = [];

const loginPath = "/login";

export function authAbsoluteUrl(path = "/") {
    if (/^https?:\/\//.test(path)) return path;
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    return `${canonicalCliAuthOrigin}${cleanPath}`;
}

export function authLoginUrl(params?: URLSearchParams | Record<string, string>) {
    const useRelativeLocalLogin = process.env.NODE_ENV !== "production";
    const url = new URL(loginPath, useRelativeLocalLogin ? "http://localhost" : canonicalCliAuthOrigin);
    if (params instanceof URLSearchParams) {
        params.forEach((value, key) => url.searchParams.set(key, value));
    } else if (params) {
        Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
    }
    return useRelativeLocalLogin ? `${url.pathname}${url.search}` : url.toString();
}

export function sameOriginAuthLoginUrl(origin: string, params?: URLSearchParams | Record<string, string>) {
    const source = new URL(origin.trim().replace(/\/$/, ""));
    const targetOrigin = source.hostname === new URL(canonicalCliAuthOrigin).hostname
        ? source.origin
        : canonicalCliAuthOrigin;
    const url = new URL(`${targetOrigin}${loginPath}`);
    if (params instanceof URLSearchParams) {
        params.forEach((value, key) => url.searchParams.set(key, value));
    } else if (params) {
        Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
    }
    return url.toString();
}
