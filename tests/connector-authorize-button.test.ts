import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ConnectorAuthorizeButton from "../app/apps/[plugin]/[connector]/connector-authorize-button";

test("connector authorization uses the Nap browser-session client flow", () => {
    const html = renderToStaticMarkup(React.createElement(ConnectorAuthorizeButton, {
        connector: "nap_connector_0123456789abcdef",
        returnUri: "https://nap-code.com/apps/figma/nap_connector_0123456789abcdef",
    }));

    assert.match(html, /Continue to provider/);
    assert.equal(html.includes("<form"), false);
    assert.equal(html.includes("chatgpt.com"), false);
});
