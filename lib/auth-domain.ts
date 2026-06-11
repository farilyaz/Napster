const fallbackAuthUrl = "https://www.nap-code.com";
const fallbackSiteUrl = "https://www.nap-code.com";
const legacyAuthIssuer = "https://auth.nap-code.com";

export const authSiteUrl = (process.env.NEXT_PUBLIC_AUTH_URL || fallbackAuthUrl)
    .trim()
    .replace(/\/$/, "");
export const publicSiteUrl = (process.env.NEXT_PUBLIC_SITE_URL || fallbackSiteUrl)
    .trim()
    .replace(/\/$/, "");
export const cliAuthIssuer = (process.env.CLI_AUTH_ISSUER || publicSiteUrl)
    .trim()
    .replace(/\/$/, "");
export const legacyCliAuthIssuers = (process.env.CLI_AUTH_LEGACY_ISSUERS || legacyAuthIssuer)
    .split(",")
    .map((issuer) => issuer.trim().replace(/\/$/, ""))
    .filter(Boolean);

const loginPath = "/login";

export function authAbsoluteUrl(path = "/") {
    if (/^https?:\/\//.test(path)) return path;
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    return `${authSiteUrl}${cleanPath}`;
}

export function authLoginUrl(params?: URLSearchParams | Record<string, string>) {
    const url = new URL(`${publicSiteUrl}${loginPath}`);
    if (params instanceof URLSearchParams) {
        params.forEach((value, key) => url.searchParams.set(key, value));
    } else if (params) {
        Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
    }
    return url.toString();
}

export function sameOriginAuthLoginUrl(origin: string, params?: URLSearchParams | Record<string, string>) {
    const cleanOrigin = origin.trim().replace(/\/$/, "");
    const url = new URL(`${cleanOrigin}${loginPath}`);
    if (params instanceof URLSearchParams) {
        params.forEach((value, key) => url.searchParams.set(key, value));
    } else if (params) {
        Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
    }
    return url.toString();
}
