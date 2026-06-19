import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";
import {
    appendCliAuthParams,
    buildCliApprovalUrl,
    cliAuthPayload,
    cliStatusForSession,
    initialCliLoginStatus,
    isFreshCliLogin,
    isCliAuthParams,
    markCliLoginCompleted,
    markCliLoginStarted,
    shouldAutoAuthorizeCliLogin,
} from "../lib/auth/cli-browser";
import { authLoginUrl, sameOriginAuthLoginUrl } from "../lib/auth-domain";
import { proxy } from "../proxy";

test("initial CLI status checks session only for configured CLI login", () => {
    assert.equal(initialCliLoginStatus(true, true), "checking");
    assert.equal(initialCliLoginStatus(true, false), "needs_login");
    assert.equal(initialCliLoginStatus(false, true), "needs_login");
});

test("CLI session status requires approval when website session exists", () => {
    assert.equal(cliStatusForSession(true, true), "needs_approval");
    assert.equal(cliStatusForSession(true, false), "needs_login");
    assert.equal(cliStatusForSession(false, true), null);
});

test("detects and preserves CLI callback params", () => {
    const source = new URLSearchParams({
        mode: "cli",
        response_type: "code",
        client_id: "client",
        redirect_uri: "http://localhost:1455/auth/callback",
        code_challenge: "challenge",
        code_challenge_method: "S256",
        state: "state",
        scope: "openid profile",
        cli_login_started: "1",
        code: "supabase-code",
        next: "/dashboard",
    });
    const target = new URL("https://www.nap-code.com");

    appendCliAuthParams(target, source);

    assert.equal(isCliAuthParams(target.searchParams), true);
    assert.equal(target.origin, "https://www.nap-code.com");
    assert.equal(target.searchParams.get("state"), "state");
    assert.equal(target.searchParams.get("redirect_uri"), "http://localhost:1455/auth/callback");
    assert.equal(target.searchParams.get("cli_login_started"), "1");
    assert.equal(target.searchParams.get("code"), null);
    assert.equal(target.searchParams.get("next"), null);
});

test("marks fresh CLI login start and completion", () => {
    const target = new URL("https://www.nap-code.com/auth/callback?cli_login_completed=1");

    markCliLoginStarted(target);
    assert.equal(target.searchParams.get("cli_login_started"), "1");
    assert.equal(target.searchParams.get("cli_login_completed"), null);
    assert.equal(isFreshCliLogin(target.searchParams), false);

    markCliLoginCompleted(target);
    assert.equal(target.searchParams.get("cli_login_started"), null);
    assert.equal(target.searchParams.get("cli_login_completed"), "1");
    assert.equal(isFreshCliLogin(target.searchParams), true);
    assert.equal(shouldAutoAuthorizeCliLogin(true, target.searchParams), true);
    assert.equal(shouldAutoAuthorizeCliLogin(false, target.searchParams), false);
});

test("CLI auth login URL uses website login page", () => {
    const url = new URL(authLoginUrl(new URLSearchParams({
        mode: "cli",
        redirect_uri: "http://localhost:1455/auth/callback",
    })));

    assert.equal(url.origin, "https://www.nap-code.com");
    assert.equal(url.pathname, "/login");
    assert.equal(url.searchParams.get("mode"), "cli");
    assert.equal(url.searchParams.get("redirect_uri"), "http://localhost:1455/auth/callback");
});

test("CLI auth login URL canonicalizes stale subdomain origins", () => {
    const staleOrigin = `https://${["auth", "nap-code", "com"].join(".")}`;
    const url = new URL(sameOriginAuthLoginUrl(staleOrigin, new URLSearchParams({
        mode: "cli",
        redirect_uri: "http://localhost:1455/auth/callback",
    })));

    assert.equal(url.origin, "https://www.nap-code.com");
    assert.equal(url.pathname, "/login");
    assert.equal(url.searchParams.get("mode"), "cli");
    assert.equal(url.searchParams.get("redirect_uri"), "http://localhost:1455/auth/callback");
});

test("stale auth host permanently redirects to website origin", () => {
    const staleHost = ["auth", "nap-code", "com"].join(".");
    const response = proxy(new NextRequest(`https://${staleHost}/login?mode=cli`, {
        headers: { host: staleHost },
    }));

    assert.equal(response.status, 308);
    assert.equal(response.headers.get("location"), "https://www.nap-code.com/login?mode=cli");
});

test("Supabase callback returns CLI users to login approval page", () => {
    const source = new URLSearchParams({
        mode: "cli",
        response_type: "code",
        client_id: "app_EMoamEEZ73f0CkXaXp7hrann",
        redirect_uri: "http://localhost:1455/auth/callback",
        code_challenge: "challenge",
        code_challenge_method: "S256",
        state: "state",
        scope: "openid profile email offline_access",
        cli_login_started: "1",
        code: "supabase-code",
        next: "/dashboard",
    });

    const url = buildCliApprovalUrl("https://www.nap-code.com", source);

    assert.equal(url.origin, "https://www.nap-code.com");
    assert.equal(url.pathname, "/login");
    assert.equal(url.searchParams.get("mode"), "cli");
    assert.equal(url.searchParams.get("redirect_uri"), "http://localhost:1455/auth/callback");
    assert.equal(url.searchParams.get("cli_login_completed"), "1");
    assert.equal(url.searchParams.get("cli_login_started"), null);
    assert.equal(url.searchParams.get("code"), null);
    assert.equal(url.searchParams.get("next"), null);
    assert.equal(shouldAutoAuthorizeCliLogin(true, url.searchParams), true);
});

test("Supabase callback preserves original CLI state when provider state changes", () => {
    const source = new URLSearchParams({
        mode: "cli",
        response_type: "code",
        client_id: "app_EMoamEEZ73f0CkXaXp7hrann",
        redirect_uri: "http://localhost:1455/auth/callback",
        code_challenge: "challenge",
        code_challenge_method: "S256",
        state: "provider-state",
        nap_cli_oauth_state: "cli-state",
        cli_login_started: "1",
    });

    const approvalUrl = new URL(buildCliApprovalUrl("https://www.nap-code.com", source));

    assert.equal(approvalUrl.searchParams.get("state"), "cli-state");
    assert.equal(approvalUrl.searchParams.get("nap_cli_oauth_state"), "cli-state");
});

test("CLI authorize payload restores original CLI state from backup", () => {
    const source = new URLSearchParams({
        mode: "cli",
        response_type: "code",
        client_id: "app_EMoamEEZ73f0CkXaXp7hrann",
        redirect_uri: "http://localhost:1455/auth/callback",
        code_challenge: "challenge",
        code_challenge_method: "S256",
        state: "provider-state",
        nap_cli_oauth_state: "cli-state",
    });

    const payload = cliAuthPayload(source);

    assert.equal(payload.state, "cli-state");
});
