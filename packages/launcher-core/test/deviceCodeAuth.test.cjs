const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  authenticateMinecraftWithDeviceCode,
} = require("../dist/auth/microsoftAuth.js");

const minecraftProfile = {
  id: "0123456789abcdef0123456789abcdef",
  name: "SolkairTester",
  skins: [{ state: "ACTIVE", url: "https://textures.minecraft.net/skin/test" }],
};

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function createDeviceFlowFetch({ failMinecraftLogin = false } = {}) {
  const requests = [];
  let tokenPollCount = 0;

  const fetchImpl = async (input, init = {}) => {
    const url = new URL(String(input));
    requests.push({ url, init });

    if (url.pathname.endsWith("/devicecode")) {
      return jsonResponse({
        device_code: "opaque-device-code",
        user_code: "ABCD-EFGH",
        verification_uri: "https://microsoft.com/devicelogin",
        verification_uri_complete: "https://microsoft.com/devicelogin?otc=ABCD-EFGH",
        expires_in: 300,
        interval: 1,
      });
    }

    if (url.pathname.endsWith("/token")) {
      const form = new URLSearchParams(String(init.body));
      assert.equal(form.get("grant_type"), "urn:ietf:params:oauth:grant-type:device_code");
      assert.equal(form.get("client_id"), "mock-public-client-id");
      assert.equal(form.get("device_code"), "opaque-device-code");
      tokenPollCount += 1;
      if (tokenPollCount === 1) {
        return jsonResponse({ error: "authorization_pending" }, 400);
      }
      return jsonResponse({
        access_token: "mock-microsoft-access-token",
        refresh_token: "mock-refresh-token",
        expires_in: 3600,
      });
    }

    if (url.pathname.endsWith("/user/authenticate")) {
      const body = JSON.parse(String(init.body));
      assert.equal(body.Properties.RpsTicket, "d=mock-microsoft-access-token");
      return jsonResponse({ Token: "mock-xbl-token" });
    }

    if (url.pathname.endsWith("/xsts/authorize")) {
      const body = JSON.parse(String(init.body));
      assert.equal(body.Properties.UserTokens[0], "mock-xbl-token");
      assert.equal(body.RelyingParty, "rp://api.minecraftservices.com/");
      return jsonResponse({
        Token: "mock-xsts-token",
        DisplayClaims: { xui: [{ uhs: "mock-xsts-user-hash" }] },
      });
    }

    if (url.pathname.endsWith("/login_with_xbox")) {
      if (failMinecraftLogin) {
        return jsonResponse({
          error: "ForbiddenOperationException",
          errorMessage: "Minecraft access was denied",
        }, 403);
      }
      assert.deepEqual(JSON.parse(String(init.body)), {
        identityToken: "XBL3.0 x=mock-xsts-user-hash;mock-xsts-token",
      });
      return jsonResponse({ access_token: "mock-minecraft-access-token", expires_in: 7200 });
    }

    if (url.pathname.endsWith("/entitlements/mcstore")) {
      assert.equal(new Headers(init.headers).get("authorization"), "Bearer mock-minecraft-access-token");
      return jsonResponse({ items: [{ name: "game_minecraft" }] });
    }

    if (url.pathname.endsWith("/minecraft/profile")) {
      assert.equal(new Headers(init.headers).get("authorization"), "Bearer mock-minecraft-access-token");
      return jsonResponse(minecraftProfile);
    }

    throw new Error(`Unexpected authentication request: ${url}`);
  };

  return { fetchImpl, requests };
}

test("device-code sign-in polls through approval and returns an owned Minecraft profile", async () => {
  const { fetchImpl, requests } = createDeviceFlowFetch();
  let prompt;
  const result = await authenticateMinecraftWithDeviceCode({
    clientId: "mock-public-client-id",
    fetchImpl,
    onDeviceCode: (deviceCodePrompt) => {
      prompt = deviceCodePrompt;
    },
  });

  assert.equal(prompt.userCode, "ABCD-EFGH");
  assert.equal(prompt.verificationUri, "https://microsoft.com/devicelogin");
  assert.equal(
    prompt.verificationUriComplete,
    "https://microsoft.com/devicelogin?otc=ABCD-EFGH"
  );
  assert.ok(prompt.expiresAt > Date.now());
  assert.equal(result.profile.name, "SolkairTester");
  assert.equal(result.accessToken, "mock-minecraft-access-token");
  assert.equal(result.refreshToken, "mock-refresh-token");
  assert.equal(result.profile.skins[0].url, "https://textures.minecraft.net/skin/test");
  assert.equal(requests.filter(({ url }) => url.pathname.endsWith("/token")).length, 2);
  assert.equal(requests.length, 8);
});

test("device-code sign-in uses the configured Microsoft tenant", async () => {
  const { fetchImpl, requests } = createDeviceFlowFetch();
  await authenticateMinecraftWithDeviceCode({
    clientId: "mock-public-client-id",
    tenant: "organizations",
    fetchImpl,
    onDeviceCode: () => {},
  });

  const microsoftRequests = requests.filter(({ url }) => url.hostname === "login.microsoftonline.com");
  assert.equal(microsoftRequests[0].url.pathname, "/organizations/oauth2/v2.0/devicecode");
  assert.equal(microsoftRequests[1].url.pathname, "/organizations/oauth2/v2.0/token");
});

test("device-code sign-in surfaces Minecraft Services error details", async () => {
  const { fetchImpl } = createDeviceFlowFetch({ failMinecraftLogin: true });

  await assert.rejects(
    authenticateMinecraftWithDeviceCode({
      clientId: "mock-public-client-id",
      fetchImpl,
      onDeviceCode: () => {},
    }),
    /Minecraft Services login failed with HTTP 403: Minecraft access was denied/
  );
});

test("device-code sign-in stops promptly when cancelled", async () => {
  const { fetchImpl, requests } = createDeviceFlowFetch();
  const controller = new AbortController();

  await assert.rejects(
    authenticateMinecraftWithDeviceCode({
      clientId: "mock-public-client-id",
      fetchImpl,
      signal: controller.signal,
      onDeviceCode: () => controller.abort(),
    }),
    /Microsoft device sign-in was cancelled/
  );
  assert.equal(requests.length, 1);
});

test("device-code sign-in rejects non-HTTPS verification URLs", async () => {
  let promptWasShown = false;
  await assert.rejects(
    authenticateMinecraftWithDeviceCode({
      clientId: "mock-public-client-id",
      fetchImpl: async () => jsonResponse({
        device_code: "opaque-device-code",
        user_code: "ABCD-EFGH",
        verification_uri: "http://example.test/sign-in",
        expires_in: 300,
        interval: 1,
      }),
      onDeviceCode: () => {
        promptWasShown = true;
      },
    }),
    /verification URLs must use HTTPS/
  );
  assert.equal(promptWasShown, false);
});

test("device-code sign-in requires a configured public client ID", async () => {
  let fetchWasCalled = false;
  await assert.rejects(
    authenticateMinecraftWithDeviceCode({
      clientId: " ",
      fetchImpl: async () => {
        fetchWasCalled = true;
        return jsonResponse({});
      },
      onDeviceCode: () => {},
    }),
    /client ID is required/
  );
  assert.equal(fetchWasCalled, false);
});
