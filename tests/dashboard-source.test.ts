import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const dashboardSource = fs.readFileSync(path.join(process.cwd(), "app/dashboard/page.tsx"), "utf8");
const dashboardRouteSource = fs.readFileSync(path.join(process.cwd(), "app/api/dashboard/route.ts"), "utf8");
const exportRouteSource = fs.readFileSync(path.join(process.cwd(), "app/api/dashboard/export/route.ts"), "utf8");
const invoiceRouteSource = fs.readFileSync(path.join(process.cwd(), "app/api/dashboard/invoices/[id]/route.ts"), "utf8");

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

test("dashboard reads canonical manual billing and entitlement data", () => {
    assert.match(dashboardRouteSource, /from\("manual_payments"\)/);
    assert.match(dashboardRouteSource, /from\("billing_invoices"\)/);
    assert.match(dashboardRouteSource, /remainingCents/);
    assert.equal(dashboardRouteSource.includes('.from("payments")'), false);
});

test("dashboard export and invoice routes require authenticated ownership", () => {
    assert.match(exportRouteSource, /getAuthenticatedProfile/);
    assert.match(exportRouteSource, /Content-Disposition/);
    assert.match(invoiceRouteSource, /getAuthenticatedProfile/);
    assert.match(invoiceRouteSource, /canViewOrganization/);
});

test("dashboard wires existing export and invoice controls to authenticated downloads", () => {
    assert.match(dashboardSource, /downloadDashboardFile/);
    assert.match(dashboardSource, /kind=usage/);
    assert.match(dashboardSource, /kind=billing/);
    assert.match(dashboardSource, /api\/dashboard\/invoices/);
});
