import assert from "node:assert/strict";
import test from "node:test";
import {
    appendCliAuthParams,
    buildCliApprovalUrl,
    cliStatusForSession,
    initialCliLoginStatus,
    isFreshCliLogin,
    isCliAuthParams,
    markCliLoginCompleted,
    markCliLoginStarted,
    shouldAutoAuthorizeCliLogin,
} from "../lib/auth/cli-browser";
import { authLoginUrl } from "../lib/auth-domain";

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
    const target = new URL("https://auth.nap-code.com");

    appendCliAuthParams(target, source);

    assert.equal(isCliAuthParams(target.searchParams), true);
    assert.equal(target.origin, "https://auth.nap-code.com");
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

test("CLI auth login URL uses login page on auth domain", () => {
    const url = new URL(authLoginUrl(new URLSearchParams({
        mode: "cli",
        redirect_uri: "http://localhost:1455/auth/callback",
    })));

    assert.equal(url.origin, "https://auth.nap-code.com");
    assert.equal(url.pathname, "/login");
    assert.equal(url.searchParams.get("mode"), "cli");
    assert.equal(url.searchParams.get("redirect_uri"), "http://localhost:1455/auth/callback");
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

    const url = buildCliApprovalUrl("https://auth.nap-code.com", source);

    assert.equal(url.origin, "https://auth.nap-code.com");
    assert.equal(url.pathname, "/login");
    assert.equal(url.searchParams.get("mode"), "cli");
    assert.equal(url.searchParams.get("redirect_uri"), "http://localhost:1455/auth/callback");
    assert.equal(url.searchParams.get("cli_login_completed"), "1");
    assert.equal(url.searchParams.get("cli_login_started"), null);
    assert.equal(url.searchParams.get("code"), null);
    assert.equal(url.searchParams.get("next"), null);
    assert.equal(shouldAutoAuthorizeCliLogin(true, url.searchParams), true);
});
