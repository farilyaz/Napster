const fallbackAuthUrl = "https://auth.nap-code.com";

export const authSiteUrl = (process.env.NEXT_PUBLIC_AUTH_URL || fallbackAuthUrl)
    .trim()
    .replace(/\/$/, "");

export function authAbsoluteUrl(path = "/login") {
    if (/^https?:\/\//.test(path)) return path;
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    return `${authSiteUrl}${cleanPath}`;
}

export function authLoginUrl(params?: URLSearchParams | Record<string, string>) {
    const url = new URL(authAbsoluteUrl("/login"));
    if (params instanceof URLSearchParams) {
        params.forEach((value, key) => url.searchParams.set(key, value));
    } else if (params) {
        Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
    }
    return url.toString();
}
