import { NextRequest, NextResponse } from "next/server";

const canonicalHost = "www.nap-code.com";

export function middleware(request: NextRequest) {
    const host = request.headers.get("host")?.split(":")[0]?.toLowerCase();

    if (host?.startsWith("auth.") && host.endsWith(".nap-code.com")) {
        const url = request.nextUrl.clone();
        url.protocol = "https:";
        url.host = canonicalHost;
        return NextResponse.redirect(url, 308);
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
