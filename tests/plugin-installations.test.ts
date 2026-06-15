import assert from "node:assert/strict";
import test from "node:test";
import {
    installCliPlugin,
    listCliPluginInstallations,
} from "../lib/marketplace/installations";
import type { ProxyAuthContext } from "../lib/proxy/auth";
import { createSupabaseAdminClient } from "../lib/supabase/admin";

type Admin = ReturnType<typeof createSupabaseAdminClient>;

const context: ProxyAuthContext = {
    accessToken: "token",
    profileId: "00000000-0000-0000-0000-000000000001",
    cliSessionId: "00000000-0000-0000-0000-000000000002",
    organizationId: null,
    email: "developer@example.com",
};

test("installed plugin listing includes configured hosted connectors", async () => {
    const admin = fakeAdmin({
        installations: [{
            enabled: true,
            plugin_catalog: { slug: "github" },
        }],
    });

    const installations = await listCliPluginInstallations(admin, context);
    assert.equal(installations.length, 1);
    assert.equal(installations[0]?.id, "github");
});

test("plugin install permits configured hosted connectors", async () => {
    let rpcCalled = false;
    const admin = fakeAdmin({
        rpc: async () => {
            rpcCalled = true;
            return { data: [{ plugin_slug: "github", enabled: true }], error: null };
        },
    });

    assert.deepEqual(await installCliPlugin(admin, context, "github"), {
        id: "github",
        enabled: true,
    });
    assert.equal(rpcCalled, true);
});

function fakeAdmin(options: {
    installations?: unknown[];
    rpc?: () => Promise<{ data: unknown; error: null }>;
}): Admin {
    const query = {
        select: () => query,
        eq: () => query,
        is: async () => ({ data: options.installations || [], error: null }),
    };
    return {
        from: () => query,
        rpc: options.rpc || (async () => ({ data: null, error: null })),
    } as unknown as Admin;
}
