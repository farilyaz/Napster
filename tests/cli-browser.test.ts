import assert from "node:assert/strict";
import test from "node:test";
import {
    appendCliAuthParams,
    cliStatusForSession,
    initialCliLoginStatus,
    isCliAuthParams,
} from "../lib/auth/cli-browser";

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
        code: "supabase-code",
        next: "/dashboard",
    });
    const target = new URL("https://www.nap-code.com/login");

    appendCliAuthParams(target, source);

    assert.equal(isCliAuthParams(target.searchParams), true);
    assert.equal(target.searchParams.get("state"), "state");
    assert.equal(target.searchParams.get("redirect_uri"), "http://localhost:1455/auth/callback");
    assert.equal(target.searchParams.get("code"), null);
    assert.equal(target.searchParams.get("next"), null);
});
