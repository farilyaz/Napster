import assert from "node:assert/strict";
import test from "node:test";
import {
    OAuthConfigurationError,
    buildProviderAuthorizationUrl,
    createOAuthTransaction,
    hashOAuthState,
    normalizeReturnUri,
} from "../lib/connectors/oauth";

test("OAuth transactions use PKCE S256 and hashed state", () => {
    withRedirectUri(() => {
        const transaction = createOAuthTransaction("https://nap-code.com/apps/github/nap_connector_test");

        assert.equal(transaction.stateHash, hashOAuthState(transaction.state));
        assert.notEqual(transaction.stateHash, transaction.state);
        assert.equal(transaction.pkceVerifier.length >= 43, true);
        assert.equal(transaction.pkceChallenge.length > 0, true);
        assert.equal(transaction.expiresAt.getTime() > Date.now(), true);
    });
});

test("provider authorization URLs preserve exact Nap redirect and minimum scopes", () => {
    withRedirectUri(() => {
        const transaction = createOAuthTransaction();
        const authorizationUrl = buildProviderAuthorizationUrl({
            authorizationUrl: "https://provider.example.com/oauth/authorize",
            clientId: "nap-client-id",
            scopes: ["read:issues", "write:issues"],
            extraAuthorizationParams: { access_type: "offline" },
        }, transaction);
        const url = new URL(authorizationUrl);

        assert.equal(url.searchParams.get("client_id"), "nap-client-id");
        assert.equal(url.searchParams.get("redirect_uri"), transaction.redirectUri);
        assert.equal(url.searchParams.get("scope"), "read:issues write:issues");
        assert.equal(url.searchParams.get("code_challenge_method"), "S256");
        assert.equal(url.searchParams.get("access_type"), "offline");
    });
});

test("provider authorization URLs support comma-delimited scopes", () => {
    withRedirectUri(() => {
        const transaction = createOAuthTransaction();
        const authorizationUrl = buildProviderAuthorizationUrl({
            authorizationUrl: "https://provider.example.com/oauth/authorize",
            clientId: "nap-client-id",
            scopes: ["read", "write", "issues:create"],
            scopeSeparator: ",",
        }, transaction);

        assert.equal(new URL(authorizationUrl).searchParams.get("scope"), "read,write,issues:create");
    });
});

test("OAuth authorization parameters cannot override security fields", () => {
    withRedirectUri(() => {
        const transaction = createOAuthTransaction();
        assert.throws(
            () => buildProviderAuthorizationUrl({
                authorizationUrl: "https://provider.example.com/oauth/authorize",
                clientId: "nap-client-id",
                scopes: [],
                extraAuthorizationParams: { redirect_uri: "https://evil.example/callback" },
            }, transaction),
            (error) => error instanceof OAuthConfigurationError
        );
    });
});

test("OAuth return URIs reject external and non-app destinations", () => {
    assert.throws(() => normalizeReturnUri("https://evil.example/apps/github"), OAuthConfigurationError);
    assert.throws(() => normalizeReturnUri("https://nap-code.com/dashboard"), OAuthConfigurationError);
    assert.equal(
        normalizeReturnUri("/apps/github/nap_connector_test"),
        "https://nap-code.com/apps/github/nap_connector_test"
    );
});

function withRedirectUri(run: () => void) {
    const previous = process.env.CONNECTOR_OAUTH_REDIRECT_URI;
    process.env.CONNECTOR_OAUTH_REDIRECT_URI = "https://nap-code.com/v1/connectors/oauth/callback";
    try {
        run();
    } finally {
        if (previous === undefined) delete process.env.CONNECTOR_OAUTH_REDIRECT_URI;
        else process.env.CONNECTOR_OAUTH_REDIRECT_URI = previous;
    }
}
