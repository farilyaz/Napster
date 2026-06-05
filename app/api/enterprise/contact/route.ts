import { NextRequest, NextResponse } from "next/server";

type EnterpriseContactBody = {
    name?: string;
    role?: string;
    company?: string;
    email?: string;
    employees?: string;
    use_case?: string;
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function cleanText(value: unknown) {
    return typeof value === "string" ? value.trim() : "";
}

function escapeHtml(value: string) {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function line(label: string, value: string) {
    return `${label}: ${value || "-"}`;
}

export async function POST(request: NextRequest) {
    try {
        const body = (await request.json()) as EnterpriseContactBody;
        const name = cleanText(body.name);
        const role = cleanText(body.role);
        const company = cleanText(body.company);
        const email = cleanText(body.email).toLowerCase();
        const employees = cleanText(body.employees);
        const useCase = cleanText(body.use_case);

        if (!name || !role || !company || !email || !employees || !useCase) {
            return NextResponse.json({ error: "Please fill every field before sending." }, { status: 400 });
        }

        if (!emailPattern.test(email)) {
            return NextResponse.json({ error: "Please enter a valid company email." }, { status: 400 });
        }

        const employeeCount = Number(employees);
        if (!Number.isFinite(employeeCount) || employeeCount < 1) {
            return NextResponse.json({ error: "Please enter a valid employee count." }, { status: 400 });
        }

        const resendKey = process.env.RESEND_API_KEY;
        if (!resendKey) {
            return NextResponse.json({ error: "Enterprise email is not configured yet." }, { status: 500 });
        }

        const to = process.env.ENTERPRISE_TO_EMAIL || "support@nap-code.com";
        const from = process.env.ENTERPRISE_FROM_EMAIL || process.env.INVITE_FROM_EMAIL || "Nap Code <support@nap-code.com>";
        const subject = `Enterprise Deal - ${company}`;
        const submittedAt = new Date().toISOString();
        const text = [
            line("Name", name),
            line("Role", role),
            line("Company", company),
            line("Company email", email),
            line("Employees", String(employeeCount)),
            line("Submitted at", submittedAt),
            "",
            "Where would they like to use Nap?",
            useCase,
        ].join("\n");

        const html = `
            <div style="background:#050505;color:#f5f5f5;font-family:Arial,sans-serif;padding:32px;">
                <div style="max-width:640px;margin:0 auto;background:#111111;border-radius:18px;padding:28px;">
                    <p style="margin:0 0 10px;color:#8a8a8a;font-size:13px;">New enterprise request</p>
                    <h1 style="margin:0 0 24px;font-size:26px;line-height:1.2;color:#ffffff;">${escapeHtml(subject)}</h1>
                    <table style="width:100%;border-collapse:collapse;color:#d8d8d8;font-size:14px;line-height:1.7;">
                        <tr><td style="padding:8px 0;color:#8a8a8a;">Name</td><td style="padding:8px 0;">${escapeHtml(name)}</td></tr>
                        <tr><td style="padding:8px 0;color:#8a8a8a;">Role</td><td style="padding:8px 0;">${escapeHtml(role)}</td></tr>
                        <tr><td style="padding:8px 0;color:#8a8a8a;">Company</td><td style="padding:8px 0;">${escapeHtml(company)}</td></tr>
                        <tr><td style="padding:8px 0;color:#8a8a8a;">Company email</td><td style="padding:8px 0;">${escapeHtml(email)}</td></tr>
                        <tr><td style="padding:8px 0;color:#8a8a8a;">Employees</td><td style="padding:8px 0;">${escapeHtml(String(employeeCount))}</td></tr>
                        <tr><td style="padding:8px 0;color:#8a8a8a;">Submitted at</td><td style="padding:8px 0;">${escapeHtml(submittedAt)}</td></tr>
                    </table>
                    <div style="margin-top:24px;padding-top:24px;border-top:1px solid #242424;">
                        <p style="margin:0 0 10px;color:#8a8a8a;font-size:13px;">Where would they like to use Nap?</p>
                        <p style="margin:0;white-space:pre-wrap;color:#f5f5f5;font-size:15px;line-height:1.7;">${escapeHtml(useCase)}</p>
                    </div>
                </div>
            </div>
        `;

        const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${resendKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                from,
                to,
                reply_to: email,
                subject,
                html,
                text,
            }),
        });

        if (!response.ok) {
            return NextResponse.json({ error: "Email provider rejected the request." }, { status: 502 });
        }

        return NextResponse.json({ sent: true });
    } catch {
        return NextResponse.json({ error: "Could not send the enterprise request." }, { status: 500 });
    }
}
