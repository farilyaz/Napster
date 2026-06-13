import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const migration = readFileSync(
    new URL("../supabase/migrations/202606130013_certify_hosted_connector.sql", import.meta.url),
    "utf8"
);

test("hosted connector certification requires verification evidence", () => {
    assert.match(migration, /p_provider_application_approved/);
    assert.match(migration, /p_sandbox_verified_at is null/);
    assert.match(migration, /p_production_verified_at is null/);
    assert.match(migration, /connector has no reviewed tools/);
});

test("hosted connector certification is service role only and atomic", () => {
    assert.match(migration, /integration_type = 'hosted_connector'/);
    assert.match(migration, /certification_status = 'certified'/);
    assert.match(migration, /set status = 'active'/);
    assert.match(migration, /from public, anon, authenticated/);
    assert.match(migration, /to service_role/);
});
