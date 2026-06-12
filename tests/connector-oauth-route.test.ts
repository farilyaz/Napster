import assert from "node:assert/strict";
import test from "node:test";
import { POST as oauthStartPost } from "../app/v1/connectors/[connector]/oauth/start/route";
import { NextRequest } from "next/server";

test("connector OAuth start rejects unauthenticated requests", async () => {
    const response = await oauthStartPost(
        new NextRequest("https://api.nap-code.com/v1/connectors/nap_connector_0123456789abcdef/oauth/start", {
            method: "POST",
            body: JSON.stringify({}),
            headers: { "Content-Type": "application/json" },
        }),
        { params: Promise.resolve({ connector: "nap_connector_0123456789abcdef" }) }
    );
    const body = await response.json();

    assert.equal(response.status, 401);
    assert.equal(body.error.code, "missing_authorization");
});

test("connector OAuth start rejects malformed connector identifiers before storage", async () => {
    const response = await oauthStartPost(
        new NextRequest("https://api.nap-code.com/v1/connectors/connector_openai/oauth/start", {
            method: "POST",
            body: JSON.stringify({}),
            headers: {
                Authorization: "Bearer invalid",
                "Content-Type": "application/json",
            },
        }),
        { params: Promise.resolve({ connector: "connector_openai" }) }
    );
    const body = await response.json();

    assert.equal(response.status, 404);
    assert.equal(body.error.code, "connector_not_found");
});
