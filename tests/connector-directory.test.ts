import assert from "node:assert/strict";
import test from "node:test";
import { connectorDirectoryApps } from "../lib/connectors/directory";

test("connector directory exposes approved Nap app metadata", () => {
    const apps = connectorDirectoryApps();
    const figma = apps.find((app) => app.id === "nap_connector_a243179642ad160b");

    assert.equal(figma?.name, "Figma");
    assert.match(figma?.description || "", /Figma workflows/);
    assert.equal(apps.every((app) => app.id.startsWith("nap_connector_")), true);
    assert.equal(JSON.stringify(apps).includes("chatgpt.com"), false);
    assert.equal(apps.some((app) => app.name === "Asana"), false);
    assert.equal(apps.length, 8);
    assert.equal(apps.some((app) => app.name === "Stripe"), false);
});

test("connector directory omits plugins without an app surface", () => {
    assert.equal(connectorDirectoryApps().some((app) => app.id === ""), false);
});
