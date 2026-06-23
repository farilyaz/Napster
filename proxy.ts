import { NextRequest, NextResponse } from "next/server";

import { demoAuthBypassEnabled } from "@/lib/demo-auth";

export function proxy(request: NextRequest) {
    if (demoAuthBypassEnabled) {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = "/dashboard";
        redirectUrl.search = "";
        return NextResponse.redirect(redirectUrl);
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/login"],
};
