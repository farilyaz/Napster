const cliAuthParamKeys = [
    "mode",
    "response_type",
    "client_id",
    "redirect_uri",
    "code_challenge",
    "code_challenge_method",
    "state",
    "scope",
    "nap_cli_oauth_state",
    "cli_login_started",
    "cli_login_completed",
];

export type CliLoginStatus = "checking" | "needs_login" | "needs_approval" | "authorizing" | "error";

export function isCliAuthParams(searchParams: URLSearchParams) {
    return searchParams.get("mode") === "cli";
}

export function initialCliLoginStatus(isCliLogin: boolean, configured: boolean): CliLoginStatus {
    return isCliLogin && configured ? "checking" : "needs_login";
}

export function cliStatusForSession(isCliLogin: boolean, hasSession: boolean) {
    if (!isCliLogin) return null;
    return hasSession ? "needs_approval" : "needs_login";
}

export function isFreshCliLogin(searchParams: URLSearchParams) {
    return searchParams.get("cli_login_completed") === "1";
}

export function shouldAutoAuthorizeCliLogin(isCliLogin: boolean, searchParams: URLSearchParams) {
    return isCliLogin && isFreshCliLogin(searchParams);
}

export function markCliLoginStarted(target: URL) {
    target.searchParams.set("cli_login_started", "1");
    target.searchParams.delete("cli_login_completed");
}

export function markCliLoginCompleted(target: URL) {
    target.searchParams.set("cli_login_completed", "1");
    target.searchParams.delete("cli_login_started");
}

export function currentCliAuthParams() {
    if (typeof window === "undefined") return new URLSearchParams();
    return new URLSearchParams(window.location.search);
}

export function appendCliAuthParams(target: URL, searchParams: URLSearchParams) {
    for (const key of cliAuthParamKeys) {
        const value = searchParams.get(key);
        if (value) target.searchParams.set(key, value);
    }
    const state = searchParams.get("state");
    if (state) target.searchParams.set("nap_cli_oauth_state", state);
}

export function buildCliApprovalUrl(origin: string, searchParams: URLSearchParams) {
    const approvalUrl = new URL("/login", origin);
    appendCliAuthParams(approvalUrl, cliAuthParamsWithRestoredState(searchParams));
    markCliLoginCompleted(approvalUrl);
    return approvalUrl;
}

export function cliAuthPayload(searchParams: URLSearchParams) {
    const params = cliAuthParamsWithRestoredState(searchParams);
    return cliAuthParamKeys.reduce<Record<string, string>>((payload, key) => {
        const value = params.get(key);
        if (value) payload[key] = value;
        return payload;
    }, {});
}

function cliAuthParamsWithRestoredState(searchParams: URLSearchParams) {
    const params = new URLSearchParams(searchParams);
    const cliState = params.get("nap_cli_oauth_state");
    if (cliState) params.set("state", cliState);
    return params;
}

export async function requestCliRedirectUrl(accessToken: string, searchParams: URLSearchParams) {
    const response = await fetch("/api/auth/cli/authorize", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify(cliAuthPayload(searchParams)),
    });

    const result = await response.json();
    if (!response.ok) {
        throw new Error(result.error_description || result.error || "Could not authorize Nap CLI.");
    }

    if (typeof result.redirectUrl !== "string") {
        throw new Error("Nap CLI authorization did not return a callback URL.");
    }

    return result.redirectUrl;
}
