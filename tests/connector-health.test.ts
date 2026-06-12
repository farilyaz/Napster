import assert from "node:assert/strict";
import test from "node:test";

import { GET as connectorHealthGet } from "../app/v1/connectors/health/route";

test("connector liveness exposes no deployment or credential details", async () => {
    const response = connectorHealthGet();
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(body, { status: "ok", service: "nap-connectors" });
    assert.equal(JSON.stringify(body).includes("secret"), false);
});
