import { demoAuthBypassEnabled } from "@/lib/demo-auth";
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
    const isDedicatedAuthHost = host === authHost && host.startsWith("auth.") && !productionSiteHosts.has(host);

    if (isDedicatedAuthHost && (pathname === "/" || pathname === "/login")) {
        if (!demoAuthBypassEnabled) {
            const rewriteUrl = request.nextUrl.clone();
            rewriteUrl.pathname = "/login";
            return NextResponse.rewrite(rewriteUrl);
        }

        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = "/dashboard";
        redirectUrl.search = "";
        return NextResponse.redirect(redirectUrl);
    }

    if (productionSiteHosts.has(host) && pathname === "/login" && authHost && !productionSiteHosts.has(authHost)) {
        const redirectUrl = new URL(authUrl);
        request.nextUrl.searchParams.forEach((value, key) => redirectUrl.searchParams.set(key, value));
        return NextResponse.redirect(redirectUrl);
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/", "/login"],
};
