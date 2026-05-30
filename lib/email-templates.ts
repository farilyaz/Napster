type OrganizationInviteEmailInput = {
    acceptUrl: string;
    email: string;
    expiresIn: string;
    logoUrl?: string;
    organizationName: string;
    role: string;
};

function escapeHtml(value: string) {
    return value.replace(/[&<>"']/g, (character) => {
        const entities: Record<string, string> = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
        };

        return entities[character] || character;
    });
}

function formatRole(role: string) {
    return role
        .split(/[\s_-]+/)
        .filter(Boolean)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(" ") || "Member";
}

export function createOrganizationInviteEmail({ acceptUrl, email, expiresIn, logoUrl = "https://www.nap-code.com/images/enterprise.svg", organizationName, role }: OrganizationInviteEmailInput) {
    const safeAcceptUrl = escapeHtml(acceptUrl);
    const safeEmail = escapeHtml(email);
    const safeExpiresIn = escapeHtml(expiresIn);
    const safeLogoUrl = escapeHtml(logoUrl);
    const safeOrganizationName = escapeHtml(organizationName);
    const safeRole = escapeHtml(formatRole(role));
    const subject = `Join ${organizationName} on Nap Code`;
    const preheader = `${safeOrganizationName} invited you to join their Nap Code workspace.`;

    return {
        subject,
        text: [
            `${organizationName} invited you to join their Nap Code workspace as ${formatRole(role)}.`,
            `Accept the invitation: ${acceptUrl}`,
            `This invitation expires in ${expiresIn}.`,
            `If you were not expecting this, you can ignore this email.`,
        ].join("\n\n"),
        html: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark">
  <meta name="supported-color-schemes" content="dark">
  <title>${safeOrganizationName} invited you to Nap Code</title>
</head>
<body style="margin:0;background:#050505;color:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${preheader}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#050505;margin:0;padding:0;">
    <tr>
      <td align="center" style="padding:44px 18px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;border-collapse:separate;border-spacing:0;">
          <tr>
            <td style="padding:1px;border-radius:28px;background:linear-gradient(135deg,#ffffff 0%,#4b4b4b 36%,#151515 72%);">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-radius:27px;background:#0a0a0a;overflow:hidden;">
                <tr>
                  <td style="padding:34px 34px 26px;background:radial-gradient(circle at top right,rgba(255,255,255,0.18),rgba(255,255,255,0) 34%),#0a0a0a;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                      <tr>
                        <td>
                          <table role="presentation" cellspacing="0" cellpadding="0">
                            <tr>
                              <td style="vertical-align:middle;">
                                <img src="${safeLogoUrl}" width="28" height="28" alt="Nap Code" style="display:block;border:0;outline:none;text-decoration:none;border-radius:8px;">
                              </td>
                              <td style="padding-left:10px;vertical-align:middle;color:#ffffff;font-size:14px;font-weight:700;letter-spacing:-0.02em;">Nap Code</td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                    <h1 style="margin:38px 0 0;font-size:38px;line-height:1.02;letter-spacing:-0.06em;font-weight:650;color:#ffffff;">You have been invited into ${safeOrganizationName}.</h1>
                    <p style="margin:18px 0 0;font-size:16px;line-height:1.7;color:#b8b8b8;">Your team is setting up a shared Nap workspace for coding-agent usage, organisation credits, security-first collaboration, and cleaner engineering workflows.</p>
                    <table role="presentation" cellspacing="0" cellpadding="0" style="margin-top:30px;">
                      <tr>
                        <td style="border-radius:14px;background:#ffffff;">
                          <a href="${safeAcceptUrl}" style="display:inline-block;padding:15px 22px;color:#000000;text-decoration:none;font-size:14px;font-weight:700;letter-spacing:-0.01em;">Accept invitation</a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td style="padding:0 34px 34px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:separate;border-spacing:0 10px;margin-top:2px;">
                      <tr>
                        <td style="width:38%;padding:14px 16px;border-radius:14px 0 0 14px;background:#121212;color:#777777;font-size:13px;">Workspace</td>
                        <td style="padding:14px 16px;border-radius:0 14px 14px 0;background:#121212;color:#ffffff;font-size:13px;font-weight:600;">${safeOrganizationName}</td>
                      </tr>
                      <tr>
                        <td style="width:38%;padding:14px 16px;border-radius:14px 0 0 14px;background:#121212;color:#777777;font-size:13px;">Role</td>
                        <td style="padding:14px 16px;border-radius:0 14px 14px 0;background:#121212;color:#ffffff;font-size:13px;font-weight:600;">${safeRole}</td>
                      </tr>
                      <tr>
                        <td style="width:38%;padding:14px 16px;border-radius:14px 0 0 14px;background:#121212;color:#777777;font-size:13px;">Sent to</td>
                        <td style="padding:14px 16px;border-radius:0 14px 14px 0;background:#121212;color:#ffffff;font-size:13px;font-weight:600;">${safeEmail}</td>
                      </tr>
                      <tr>
                        <td style="width:38%;padding:14px 16px;border-radius:14px 0 0 14px;background:#121212;color:#777777;font-size:13px;">Expires</td>
                        <td style="padding:14px 16px;border-radius:0 14px 14px 0;background:#121212;color:#ffffff;font-size:13px;font-weight:600;">${safeExpiresIn}</td>
                      </tr>
                    </table>
                    <p style="margin:26px 0 0;font-size:13px;line-height:1.7;color:#818181;">If the button does not work, paste this link into your browser:</p>
                    <p style="margin:8px 0 0;font-size:12px;line-height:1.6;color:#a8a8a8;word-break:break-all;">${safeAcceptUrl}</p>
                    <div style="height:1px;background:#1f1f1f;margin:30px 0 22px;"></div>
                    <p style="margin:0;font-size:12px;line-height:1.7;color:#6f6f6f;">You received this because an organisation admin invited you to Nap Code. If this was not expected, you can safely ignore it.</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:22px 12px 0;color:#5f5f5f;font-size:12px;line-height:1.6;">Nap Code<br>Security-focused coding agent workflows for production teams.</td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
    };
}
