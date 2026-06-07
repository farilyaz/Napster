import { NextRequest, NextResponse } from "next/server";

function hostFromUrl(url: string) {
    try {
        return new URL(url).host.toLowerCase();
    } catch {
        return "";
    }
}

const authUrl = (process.env.NEXT_PUBLIC_AUTH_URL || "https://auth.nap-code.com").trim().replace(/\/$/, "");
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.nap-code.com").trim().replace(/\/$/, "");
const authHost = hostFromUrl(authUrl);
const primaryHost = hostFromUrl(siteUrl);
const productionSiteHosts = new Set([primaryHost, "www.nap-code.com", "nap-code.com"].filter(Boolean));

export function proxy(request: NextRequest) {
    const host = request.headers.get("host")?.toLowerCase() || "";
    const pathname = request.nextUrl.pathname;

    if (host === authHost && pathname === "/") {
        const rewriteUrl = request.nextUrl.clone();
        rewriteUrl.pathname = "/login";
        return NextResponse.rewrite(rewriteUrl);
    }

    if (productionSiteHosts.has(host) && pathname === "/login") {
        const redirectUrl = new URL(`${authUrl}/login`);
        request.nextUrl.searchParams.forEach((value, key) => redirectUrl.searchParams.set(key, value));
        return NextResponse.redirect(redirectUrl);
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/", "/login"],
};
