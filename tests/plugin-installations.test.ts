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

test("installed plugin listing hides entries that are not statically certified", async () => {
    const admin = fakeAdmin({
        installations: [{
            enabled: true,
            plugin_catalog: { slug: "github" },
        }],
    });

    assert.deepEqual(await listCliPluginInstallations(admin, context), []);
});

test("plugin install fails closed before database mutation when certification is pending", async () => {
    let rpcCalled = false;
    const admin = fakeAdmin({
        rpc: async () => {
            rpcCalled = true;
            return { data: null, error: null };
        },
    });

    await assert.rejects(() => installCliPlugin(admin, context, "github"), /not available/i);
    assert.equal(rpcCalled, false);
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
