import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import ConnectorSetupPage from "../app/apps/[plugin]/[connector]/page";

test("connector app page renders legacy source connector ids on Nap", async () => {
    const element = await ConnectorSetupPage({
        params: Promise.resolve({
            plugin: "figma",
            connector: "connector_68df038e0ba48191908c8434991bbac2",
        }),
    });
    const html = renderToStaticMarkup(element);

    assert.match(html, /Nap Apps/);
    assert.match(html, /figma/i);
    assert.match(html, /Integration not available yet/);
    assert.equal(html.includes("chatgpt.com"), false);
});

test("connector app page renders Nap connector ids on Nap", async () => {
    const element = await ConnectorSetupPage({
        params: Promise.resolve({
            plugin: "figma",
            connector: "nap_connector_0123456789abcdef",
        }),
    });
    const html = renderToStaticMarkup(element);

    assert.match(html, /Nap Apps/);
    assert.equal(html.includes("chatgpt.com"), false);
});
