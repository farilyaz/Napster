import assert from "node:assert/strict";
import test from "node:test";
import { authenticateBrowserConnectorRequest } from "../lib/connectors/browser-auth";

test("connector browser auth resolves the signed-in Supabase user", async () => {
    const request = new Request("https://nap-code.com/v1/connectors/example/oauth/start", {
        headers: { Authorization: "Bearer browser-token" },
    });
    const authClient = {
        auth: {
            async getUser(token: string) {
                assert.equal(token, "browser-token");
                return {
                    data: { user: { id: "profile-1", email: "user@example.com" } },
                    error: null,
                };
            },
        },
    };

    const context = await authenticateBrowserConnectorRequest(request, authClient as never);

    assert.deepEqual(context, {
        profileId: "profile-1",
        organizationId: null,
        email: "user@example.com",
    });
});
