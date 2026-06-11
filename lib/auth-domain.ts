const fallbackAuthUrl = "https://auth.nap-code.com";
const legacyAuthIssuer = "https://www.nap-code.com";

export const authSiteUrl = (process.env.NEXT_PUBLIC_AUTH_URL || fallbackAuthUrl)
    .trim()
    .replace(/\/$/, "");
export const cliAuthIssuer = (process.env.CLI_AUTH_ISSUER || authSiteUrl)
    .trim()
    .replace(/\/$/, "");
export const legacyCliAuthIssuers = (process.env.CLI_AUTH_LEGACY_ISSUERS || legacyAuthIssuer)
    .split(",")
    .map((issuer) => issuer.trim().replace(/\/$/, ""))
    .filter(Boolean);

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.nap-code.com").trim().replace(/\/$/, "");

function hostFromUrl(url: string) {
    try {
        return new URL(url).host.toLowerCase();
    } catch {
        return "";
    }
}

const authHost = hostFromUrl(authSiteUrl);
const siteHost = hostFromUrl(siteUrl);
const mainSiteHosts = new Set([siteHost, "www.nap-code.com", "nap-code.com"].filter(Boolean));
const loginPath = mainSiteHosts.has(authHost) ? "/login" : "/";

export function authAbsoluteUrl(path = "/") {
    if (/^https?:\/\//.test(path)) return path;
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    return `${authSiteUrl}${cleanPath}`;
}

export function authLoginUrl(params?: URLSearchParams | Record<string, string>) {
    const url = new URL(authAbsoluteUrl(loginPath));
    if (params instanceof URLSearchParams) {
        params.forEach((value, key) => url.searchParams.set(key, value));
    } else if (params) {
        Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
    }
    return url.toString();
}
