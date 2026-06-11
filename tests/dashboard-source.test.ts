import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const dashboardSource = fs.readFileSync(path.join(process.cwd(), "app/dashboard/page.tsx"), "utf8");

test("production dashboard page does not include hardcoded organisation people", () => {
    for (const forbidden of [
        "Prathmesh Avhad",
        "Farzeen Ilyas Zargar",
        "Security Agent",
        "Frontend Team",
        "Platform Lead",
        "member-prathmesh",
        "invite-frontend",
    ]) {
        assert.equal(dashboardSource.includes(forbidden), false, forbidden);
    }
});

test("production dashboard page does not include hardcoded billing upsell values", () => {
    for (const forbidden of [
        "$500",
        "Request Max access",
        "High-reasoning coding sessions",
        "24/7 dedicated support",
    ]) {
        assert.equal(dashboardSource.includes(forbidden), false, forbidden);
    }
});

test("dashboard page renders from explicit access states", () => {
    assert.equal(dashboardSource.includes("dashboardState"), true);
    assert.equal(dashboardSource.includes("access_active_no_usage"), true);
    assert.equal(dashboardSource.includes("access_active_with_usage"), true);
    assert.equal(dashboardSource.includes("Nap access is not active"), true);
});
