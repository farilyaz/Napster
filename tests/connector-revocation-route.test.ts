import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";

import { POST as revokeConnectorPost } from "../app/v1/connectors/accounts/[account]/revoke/route";

const accountId = "123e4567-e89b-42d3-a456-426614174000";

test("connector revocation rejects unauthenticated requests", async () => {
    const response = await revokeConnectorPost(
        new NextRequest(`https://api.nap-code.com/v1/connectors/accounts/${accountId}/revoke`, { method: "POST" }),
        { params: Promise.resolve({ account: accountId }) }
    );
    const body = await response.json();

    assert.equal(response.status, 401);
    assert.equal(body.error.code, "missing_authorization");
});

test("connector revocation rejects malformed account identifiers before storage", async () => {
    const response = await revokeConnectorPost(
        new NextRequest("https://api.nap-code.com/v1/connectors/accounts/not-an-id/revoke", {
            method: "POST",
            headers: { Authorization: "Bearer invalid" },
        }),
        { params: Promise.resolve({ account: "not-an-id" }) }
    );
    const body = await response.json();

    assert.equal(response.status, 404);
    assert.equal(body.error.code, "connector_account_not_found");
});
