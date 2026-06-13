import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import ConnectorSetupPage from "../app/apps/[plugin]/[connector]/page";

async function renderConnectorPage(plugin: string, connector: string) {
    const element = await ConnectorSetupPage({
        params: Promise.resolve({ plugin, connector }),
    });
    return renderToStaticMarkup(element);
}

test("connector app page renders legacy source connector ids on Nap", async () => {
    const html = await renderConnectorPage(
        "figma",
        "connector_68df038e0ba48191908c8434991bbac2"
    );

    assert.match(html, /Nap Apps/);
    assert.match(html, /figma/i);
    assert.match(html, /Integration not available yet/);
    assert.match(html, /Provider setup required/);
    assert.match(html, /Nap has not completed the official provider setup/);
    assert.equal(html.includes("chatgpt.com"), false);
});

test("connector app page renders Nap connector ids on Nap", async () => {
    const html = await renderConnectorPage("figma", "nap_connector_0123456789abcdef");

    assert.match(html, /Nap Apps/);
    assert.match(html, /Provider setup required/);
    assert.equal(html.includes("chatgpt.com"), false);
});

test("connector app page hides plugins outside the Nap 30", async () => {
    await assert.rejects(
        () => renderConnectorPage("asana", "nap_connector_0123456789abcdef"),
        /NEXT_HTTP_ERROR_FALLBACK;404/
    );
});
