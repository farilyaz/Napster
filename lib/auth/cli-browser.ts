const cliAuthParamKeys = [
    "mode",
    "response_type",
    "client_id",
    "redirect_uri",
    "code_challenge",
    "code_challenge_method",
    "state",
    "scope",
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

export function currentCliAuthParams() {
    if (typeof window === "undefined") return new URLSearchParams();
    return new URLSearchParams(window.location.search);
}

export function appendCliAuthParams(target: URL, searchParams: URLSearchParams) {
    for (const key of cliAuthParamKeys) {
        const value = searchParams.get(key);
        if (value) target.searchParams.set(key, value);
    }
}

export function cliAuthPayload(searchParams: URLSearchParams) {
    return cliAuthParamKeys.reduce<Record<string, string>>((payload, key) => {
        const value = searchParams.get(key);
        if (value) payload[key] = value;
        return payload;
    }, {});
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
