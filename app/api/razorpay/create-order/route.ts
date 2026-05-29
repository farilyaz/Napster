import { NextResponse } from "next/server";

export async function POST() {
    return NextResponse.json({
        error: "Self-serve payments are disabled.",
        code: "payments_disabled",
    }, {
        status: 410,
        headers: { "X-Nap-Error-Code": "payments_disabled" },
    });
}
