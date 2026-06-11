import { demoAuthBypassEnabled } from "@/lib/demo-auth";
import { NextRequest, NextResponse } from "next/server";

const canonicalHost = "www.nap-code.com";
const productionSiteHosts = new Set([canonicalHost, "nap-code.com"]);

function requestHost(request: NextRequest) {
    return request.headers.get("host")?.split(":")[0]?.toLowerCase() || "";
}

function isStaleAuthHost(host: string) {
    return host.startsWith("auth.") && host.endsWith(".nap-code.com");
}

export function proxy(request: NextRequest) {
    const host = requestHost(request);
    const pathname = request.nextUrl.pathname;

    if (isStaleAuthHost(host)) {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.protocol = "https:";
        redirectUrl.host = canonicalHost;
        return NextResponse.redirect(redirectUrl, 308);
    }

    if (demoAuthBypassEnabled && productionSiteHosts.has(host) && pathname === "/login") {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = "/dashboard";
        redirectUrl.search = "";
        return NextResponse.redirect(redirectUrl);
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
