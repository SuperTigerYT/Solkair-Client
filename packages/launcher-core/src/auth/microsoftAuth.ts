import { createServer, type Server } from "node:http";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";

const MICROSOFT_AUTHORITY = "https://login.microsoftonline.com";
const XBOX_USER_AUTH_URL = "https://user.auth.xboxlive.com/user/authenticate";
const XBOX_XSTS_URL = "https://xsts.auth.xboxlive.com/xsts/authorize";
const MINECRAFT_LOGIN_URL = "https://api.minecraftservices.com/authentication/login_with_xbox";
const MINECRAFT_ENTITLEMENTS_URL = "https://api.minecraftservices.com/entitlements/mcstore";
const MINECRAFT_PROFILE_URL = "https://api.minecraftservices.com/minecraft/profile";
const DEFAULT_TIMEOUT_MS = 5 * 60 * 1000;
const DEFAULT_SCOPES = ["XboxLive.signin", "offline_access"];

export interface MicrosoftAuthOptions {
  clientId: string;
  openBrowser: (url: string) => Promise<void>;
  tenant?: string;
  scopes?: string[];
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export interface MicrosoftDeviceCodePrompt {
  userCode: string;
  verificationUri: string;
  verificationUriComplete?: string;
  expiresAt: number;
}

export interface MicrosoftDeviceCodeOptions {
  clientId: string;
  onDeviceCode: (prompt: MicrosoftDeviceCodePrompt) => void;
  tenant?: string;
  scopes?: string[];
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
}

export interface MinecraftProfile {
  id: string;
  name: string;
  skins?: unknown[];
  capes?: unknown[];
}

export interface MinecraftAuthResult {
  profile: MinecraftProfile;
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
  microsoftExpiresAt: number;
}

export interface MinecraftSession {
  uuid: string;
  username: string;
  mcAccessToken: string;
  mcExpiresAt: number;
  msRefreshToken: string;
  msExpiresAt: number;
  skinUrl?: string;
}

interface OAuthLoopbackListener {
  redirectUri: string;
  code: Promise<string>;
  close: () => Promise<void>;
}

interface MicrosoftTokens {
  accessToken: string;
  refreshToken?: string;
  expiresIn: number;
}

type JsonRecord = Record<string, unknown>;

export async function authenticateMinecraft(
  options: MicrosoftAuthOptions
): Promise<MinecraftAuthResult> {
  if (!options.clientId.trim()) {
    throw new Error("A Microsoft OAuth client ID is required.");
  }

  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  if (typeof fetchImpl !== "function") {
    throw new Error("This runtime does not provide fetch.");
  }

  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const tenant = options.tenant ?? "consumers";
  const authority = `${MICROSOFT_AUTHORITY}/${encodeURIComponent(tenant)}/oauth2/v2.0`;
  const scopes = options.scopes ?? DEFAULT_SCOPES;
  const state = randomBytes(32).toString("base64url");
  const codeVerifier = randomBytes(32).toString("base64url");
  const codeChallenge = createHash("sha256").update(codeVerifier).digest("base64url");
  const listener = await createOAuthLoopbackListener(state, timeoutMs);

  let authorizationCode: string;
  try {
    const authorizationUrl = new URL(`${authority}/authorize`);
    authorizationUrl.search = new URLSearchParams({
      client_id: options.clientId,
      response_type: "code",
      response_mode: "query",
      redirect_uri: listener.redirectUri,
      scope: scopes.join(" "),
      state,
      code_challenge: codeChallenge,
      code_challenge_method: "S256",
    }).toString();

    await options.openBrowser(authorizationUrl.toString());
    authorizationCode = await listener.code;
  } finally {
    await listener.close();
  }

  const microsoftTokens = await exchangeAuthorizationCode(
    fetchImpl,
    authority,
    options.clientId,
    listener.redirectUri,
    authorizationCode,
    codeVerifier,
    scopes
  );
  return completeMinecraftAuthentication(fetchImpl, microsoftTokens);
}

export async function authenticateMinecraftWithDeviceCode(
  options: MicrosoftDeviceCodeOptions
): Promise<MinecraftAuthResult> {
  if (!options.clientId.trim()) {
    throw new Error("A Microsoft OAuth client ID is required.");
  }

  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  if (typeof fetchImpl !== "function") {
    throw new Error("This runtime does not provide fetch.");
  }

  const tenant = options.tenant ?? "consumers";
  const authority = `${MICROSOFT_AUTHORITY}/${encodeURIComponent(tenant)}/oauth2/v2.0`;
  const scopes = options.scopes ?? DEFAULT_SCOPES;
  const signal = options.signal;
  const deviceCodeResponse = await requestJson(fetchImpl, `${authority}/devicecode`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: options.clientId,
      scope: scopes.join(" "),
    }),
    signal,
  }, "Microsoft device authorization");

  const deviceCode = requireString(deviceCodeResponse, "device_code", "Microsoft device authorization");
  const expiresIn = Number(deviceCodeResponse.expires_in);
  const intervalSeconds = Number(deviceCodeResponse.interval);
  if (!Number.isFinite(expiresIn) || expiresIn <= 0) {
    throw new Error("Microsoft device authorization returned an invalid code expiry.");
  }
  if (!Number.isFinite(intervalSeconds) || intervalSeconds <= 0) {
    throw new Error("Microsoft device authorization returned an invalid polling interval.");
  }

  const verificationUri = requireString(
    deviceCodeResponse,
    "verification_uri",
    "Microsoft device authorization"
  );
  const verificationUriComplete = optionalString(deviceCodeResponse, "verification_uri_complete");
  assertHttpsVerificationUri(verificationUri);
  if (verificationUriComplete) assertHttpsVerificationUri(verificationUriComplete);

  options.onDeviceCode({
    userCode: requireString(deviceCodeResponse, "user_code", "Microsoft device authorization"),
    verificationUri,
    verificationUriComplete,
    expiresAt: Date.now() + expiresIn * 1000,
  });

  let pollIntervalMs = Math.max(intervalSeconds * 1000, 1000);
  const expiresAt = Date.now() + expiresIn * 1000;
  let microsoftTokens: MicrosoftTokens | undefined;

  while (!microsoftTokens) {
    if (signal?.aborted) {
      throw new Error("Microsoft device sign-in was cancelled.");
    }

    const remainingMs = expiresAt - Date.now();
    if (remainingMs <= 0) {
      throw new Error("Microsoft device sign-in code expired.");
    }

    try {
      await delay(Math.min(pollIntervalMs, remainingMs), undefined, signal ? { signal } : undefined);
    } catch (error) {
      if (signal?.aborted) {
        throw new Error("Microsoft device sign-in was cancelled.", { cause: error });
      }
      throw error;
    }

    if (signal?.aborted) {
      throw new Error("Microsoft device sign-in was cancelled.");
    }

    const response = await fetchImpl(`${authority}/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: options.clientId,
        grant_type: "urn:ietf:params:oauth:grant-type:device_code",
        device_code: deviceCode,
      }),
      signal,
    });
    const payload = await readJsonPayload(response, "Microsoft device token poll");

    if (!response.ok) {
      const errorCode = isRecord(payload) ? optionalString(payload, "error") : undefined;
      if (errorCode === "authorization_pending") continue;
      if (errorCode === "slow_down") {
        pollIntervalMs += 5000;
        continue;
      }
      if (errorCode === "authorization_declined") {
        throw new Error("Microsoft sign-in was declined.");
      }
      if (errorCode === "expired_token") {
        throw new Error("Microsoft device sign-in code expired.");
      }

      const detail = isRecord(payload) ? optionalString(payload, "error_description") : undefined;
      throw new Error(
        `Microsoft device token poll failed with HTTP ${response.status}${detail ? `: ${detail}` : "."}`
      );
    }

    if (!isRecord(payload)) {
      throw new Error("Microsoft device token poll returned an invalid response.");
    }
    microsoftTokens = readMicrosoftTokens(payload, "Microsoft device token poll");
  }

  return completeMinecraftAuthentication(fetchImpl, microsoftTokens);
}

export class SolkairMicrosoftAuth {
  private readonly clientId: string;
  private readonly tenant: string;
  private readonly fetchImpl: typeof fetch;

  constructor(clientId: string, tenant = "consumers", fetchImpl: typeof fetch = globalThis.fetch) {
    this.clientId = clientId;
    this.tenant = tenant;
    this.fetchImpl = fetchImpl;
  }

  async beginInteractiveLogin(
    openExternalUrl: (url: string) => void | Promise<void>
  ): Promise<MinecraftSession> {
    const result = await authenticateMinecraft({
      clientId: this.clientId,
      tenant: this.tenant,
      fetchImpl: this.fetchImpl,
      openBrowser: (url) => Promise.resolve(openExternalUrl(url)),
    });
    return toMinecraftSession(result);
  }

  async beginDeviceCodeLogin(
    onDeviceCode: (prompt: MicrosoftDeviceCodePrompt) => void,
    signal?: AbortSignal
  ): Promise<MinecraftSession> {
    const result = await authenticateMinecraftWithDeviceCode({
      clientId: this.clientId,
      tenant: this.tenant,
      fetchImpl: this.fetchImpl,
      onDeviceCode,
      signal,
    });
    return toMinecraftSession(result);
  }

  async refreshSession(refreshToken: string): Promise<MinecraftSession> {
    if (!refreshToken.trim()) {
      throw new Error("A Microsoft refresh token is required.");
    }

    const microsoftTokens = await refreshMicrosoftTokens(
      this.fetchImpl,
      this.clientId,
      this.tenant,
      refreshToken
    );
    const result = await completeMinecraftAuthentication(this.fetchImpl, microsoftTokens);
    return toMinecraftSession(result, refreshToken);
  }
}

async function completeMinecraftAuthentication(
  fetchImpl: typeof fetch,
  microsoftTokens: MicrosoftTokens
): Promise<MinecraftAuthResult> {
  const xbl = await authenticateXboxUser(fetchImpl, microsoftTokens.accessToken);
  const xsts = await authorizeXboxXsts(fetchImpl, xbl.token);
  const minecraft = await loginToMinecraft(fetchImpl, xsts.userHash, xsts.token);

  await verifyMinecraftOwnership(fetchImpl, minecraft.accessToken);
  const profile = await getMinecraftProfile(fetchImpl, minecraft.accessToken);

  return {
    profile,
    accessToken: minecraft.accessToken,
    refreshToken: microsoftTokens.refreshToken,
    expiresAt: Date.now() + minecraft.expiresIn * 1000,
    microsoftExpiresAt: Date.now() + microsoftTokens.expiresIn * 1000,
  };
}

async function createOAuthLoopbackListener(
  expectedState: string,
  timeoutMs: number
): Promise<OAuthLoopbackListener> {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new Error("OAuth timeout must be a positive number of milliseconds.");
  }

  let resolveCode!: (code: string) => void;
  let rejectCode!: (error: Error) => void;
  let settled = false;
  let server: Server;
  const code = new Promise<string>((resolve, reject) => {
    resolveCode = resolve;
    rejectCode = reject;
  });
  void code.catch(() => undefined);

  const settleError = (error: Error): void => {
    if (settled) return;
    settled = true;
    rejectCode(error);
  };

  const timeout = setTimeout(
    () => settleError(new Error("Timed out waiting for Microsoft sign-in.")),
    timeoutMs
  );

  server = createServer((request, response) => {
    if (settled) {
      response.writeHead(410).end();
      return;
    }

    if (request.method !== "GET") {
      response.writeHead(405).end("Method not allowed.");
      return;
    }

    const callbackUrl = new URL(request.url ?? "/", "http://127.0.0.1");
    if (callbackUrl.pathname !== "/callback") {
      response.writeHead(404).end("Not found.");
      return;
    }

    const returnedState = callbackUrl.searchParams.get("state");
    if (!returnedState || !constantTimeEquals(returnedState, expectedState)) {
      response.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" })
        .end("Invalid sign-in state. You can close this window.");
      settleError(new Error("Microsoft sign-in returned an invalid state."));
      return;
    }

    const oauthError = callbackUrl.searchParams.get("error");
    if (oauthError) {
      response.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" })
        .end("Microsoft sign-in was not completed. You can close this window.");
      const description = callbackUrl.searchParams.get("error_description");
      settleError(new Error(
        description ? `Microsoft sign-in failed: ${description}` : `Microsoft sign-in failed: ${oauthError}`
      ));
      return;
    }

    const authorizationCode = callbackUrl.searchParams.get("code");
    if (!authorizationCode) {
      response.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" })
        .end("No authorization code was received. You can close this window.");
      settleError(new Error("Microsoft sign-in returned no authorization code."));
      return;
    }

    settled = true;
    clearTimeout(timeout);
    response.writeHead(200, {
      "Cache-Control": "no-store",
      "Content-Type": "text/plain; charset=utf-8",
    }).end("Sign-in complete. You can close this window and return to Solkair Launcher.");
    resolveCode(authorizationCode);
  });

  const listen = new Promise<void>((resolve, reject) => {
    const onListenError = (error: Error): void => reject(error);
    server.once("error", onListenError);
    server.listen(0, "127.0.0.1", () => {
      server.removeListener("error", onListenError);
      resolve();
    });
  });

  try {
    await listen;
  } catch (error) {
    clearTimeout(timeout);
    if (server.listening) server.close();
    throw error;
  }

  server.on("error", settleError);
  const address = server.address();
  if (!address || typeof address === "string") {
    clearTimeout(timeout);
    if (server.listening) server.close();
    throw new Error("Could not determine the OAuth callback listener address.");
  }

  return {
    redirectUri: `http://127.0.0.1:${address.port}/callback`,
    code,
    close: () => new Promise<void>((resolve, reject) => {
      clearTimeout(timeout);
      if (!server.listening) {
        resolve();
        return;
      }
      server.close((error) => error ? reject(error) : resolve());
    }),
  };
}

async function exchangeAuthorizationCode(
  fetchImpl: typeof fetch,
  authority: string,
  clientId: string,
  redirectUri: string,
  authorizationCode: string,
  codeVerifier: string,
  scopes: string[]
): Promise<MicrosoftTokens> {
  const form = new URLSearchParams({
    client_id: clientId,
    grant_type: "authorization_code",
    code: authorizationCode,
    redirect_uri: redirectUri,
    code_verifier: codeVerifier,
    scope: scopes.join(" "),
  });
  const response = await requestJson(fetchImpl, `${authority}/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form,
  }, "Microsoft token exchange");

  return readMicrosoftTokens(response, "Microsoft token exchange");
}

async function refreshMicrosoftTokens(
  fetchImpl: typeof fetch,
  clientId: string,
  tenant: string,
  refreshToken: string
): Promise<MicrosoftTokens> {
  const authority = `${MICROSOFT_AUTHORITY}/${encodeURIComponent(tenant)}/oauth2/v2.0`;
  const response = await requestJson(fetchImpl, `${authority}/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      scope: DEFAULT_SCOPES.join(" "),
    }),
  }, "Microsoft token refresh");

  const tokens = readMicrosoftTokens(response, "Microsoft token refresh");
  return {
    ...tokens,
    refreshToken: tokens.refreshToken ?? refreshToken,
  };
}

function readMicrosoftTokens(response: JsonRecord, stage: string): MicrosoftTokens {
  const expiresIn = Number(response.expires_in);
  if (!Number.isFinite(expiresIn) || expiresIn <= 0) {
    throw new Error(`${stage} returned an invalid token expiry.`);
  }
  return {
    accessToken: requireString(response, "access_token", stage),
    refreshToken: optionalString(response, "refresh_token"),
    expiresIn,
  };
}

function toMinecraftSession(
  result: MinecraftAuthResult,
  fallbackRefreshToken?: string
): MinecraftSession {
  const refreshToken = result.refreshToken ?? fallbackRefreshToken;
  if (!refreshToken) {
    throw new Error("Microsoft did not return a refresh token; check the OAuth offline_access scope.");
  }

  const activeSkin = result.profile.skins?.find((skin) =>
    isRecord(skin) && skin.state === "ACTIVE" && typeof skin.url === "string"
  );
  return {
    uuid: result.profile.id,
    username: result.profile.name,
    mcAccessToken: result.accessToken,
    mcExpiresAt: result.expiresAt,
    msRefreshToken: refreshToken,
    msExpiresAt: result.microsoftExpiresAt,
    skinUrl: isRecord(activeSkin) ? optionalString(activeSkin, "url") : undefined,
  };
}

async function authenticateXboxUser(
  fetchImpl: typeof fetch,
  microsoftAccessToken: string
): Promise<{ token: string }> {
  const response = await requestJson(fetchImpl, XBOX_USER_AUTH_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      Properties: {
        AuthMethod: "RPS",
        SiteName: "user.auth.xboxlive.com",
        RpsTicket: `d=${microsoftAccessToken}`,
      },
      RelyingParty: "http://auth.xboxlive.com",
      TokenType: "JWT",
    }),
  }, "Xbox Live user authentication");

  return {
    token: requireString(response, "Token", "Xbox Live user authentication"),
  };
}

async function authorizeXboxXsts(
  fetchImpl: typeof fetch,
  xboxUserToken: string
): Promise<{ token: string; userHash: string }> {
  const response = await requestJson(fetchImpl, XBOX_XSTS_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      Properties: {
        SandboxId: "RETAIL",
        UserTokens: [xboxUserToken],
      },
      RelyingParty: "rp://api.minecraftservices.com/",
      TokenType: "JWT",
    }),
  }, "Xbox XSTS authorization");

  return {
    token: requireString(response, "Token", "Xbox XSTS authorization"),
    userHash: getUserHash(response, "Xbox XSTS authorization"),
  };
}

async function loginToMinecraft(
  fetchImpl: typeof fetch,
  userHash: string,
  xstsToken: string
): Promise<{ accessToken: string; expiresIn: number }> {
  const response = await requestJson(fetchImpl, MINECRAFT_LOGIN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ identityToken: `XBL3.0 x=${userHash};${xstsToken}` }),
  }, "Minecraft Services login");

  const expiresIn = Number(response.expires_in);
  if (!Number.isFinite(expiresIn) || expiresIn <= 0) {
    throw new Error("Minecraft Services login returned an invalid token expiry.");
  }

  return {
    accessToken: requireString(response, "access_token", "Minecraft Services login"),
    expiresIn,
  };
}

async function verifyMinecraftOwnership(
  fetchImpl: typeof fetch,
  minecraftAccessToken: string
): Promise<void> {
  const response = await requestJson(fetchImpl, MINECRAFT_ENTITLEMENTS_URL, {
    headers: { Authorization: `Bearer ${minecraftAccessToken}`, Accept: "application/json" },
  }, "Minecraft ownership check");

  const items = response.items;
  if (!Array.isArray(items)) {
    throw new Error("Minecraft ownership check returned an invalid entitlement list.");
  }

  const owned = items.some((item: unknown) => {
    if (!isRecord(item) || typeof item.name !== "string") return false;
    return item.name === "game_minecraft" || item.name === "product_minecraft";
  });
  if (!owned) {
    throw new Error("This Microsoft account does not own Minecraft: Java Edition.");
  }
}

async function getMinecraftProfile(
  fetchImpl: typeof fetch,
  minecraftAccessToken: string
): Promise<MinecraftProfile> {
  const response = await requestJson(fetchImpl, MINECRAFT_PROFILE_URL, {
    headers: { Authorization: `Bearer ${minecraftAccessToken}`, Accept: "application/json" },
  }, "Minecraft profile lookup");

  const profile: MinecraftProfile = {
    id: requireString(response, "id", "Minecraft profile lookup"),
    name: requireString(response, "name", "Minecraft profile lookup"),
  };

  if (Array.isArray(response.skins)) profile.skins = response.skins;
  if (Array.isArray(response.capes)) profile.capes = response.capes;
  return profile;
}

async function requestJson(
  fetchImpl: typeof fetch,
  url: string,
  init: RequestInit,
  stage: string
): Promise<JsonRecord> {
  const response = await fetchImpl(url, init);
  const payload = await readJsonPayload(response, stage);

  if (!response.ok) {
    if (stage === "Xbox XSTS authorization" && isRecord(payload)) {
      const xerr = Number(payload.XErr);
      if (xerr === 2148916233) {
        throw new Error("This Microsoft account does not have an Xbox profile linked.");
      }
      if (xerr === 2148916238) {
        throw new Error("Child account detected: an adult must add this account to an Xbox Family.");
      }
    }

    const detail = isRecord(payload)
      ? optionalString(payload, "error_description") ??
        optionalString(payload, "errorMessage") ??
        optionalString(payload, "error") ??
        (typeof payload.XErr === "number" ? String(payload.XErr) : optionalString(payload, "XErr"))
      : undefined;
    throw new Error(`${stage} failed with HTTP ${response.status}${detail ? `: ${detail}` : "."}`);
  }

  if (!isRecord(payload)) {
    throw new Error(`${stage} returned an invalid response.`);
  }
  return payload;
}

async function readJsonPayload(response: Response, stage: string): Promise<unknown> {
  const text = await response.text();
  let payload: unknown = {};

  if (text) {
    try {
      payload = JSON.parse(text);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      throw new Error(`${stage} returned an invalid JSON response.`, { cause: error });
    }
  }

  return payload;
}

function getUserHash(response: JsonRecord, stage: string): string {
  const displayClaims = response.DisplayClaims;
  if (!isRecord(displayClaims) || !Array.isArray(displayClaims.xui)) {
    throw new Error(`${stage} returned no Xbox user claims.`);
  }

  const firstClaim = displayClaims.xui[0];
  if (!isRecord(firstClaim) || typeof firstClaim.uhs !== "string" || !firstClaim.uhs) {
    throw new Error(`${stage} returned no Xbox user hash.`);
  }
  return firstClaim.uhs;
}

function requireString(response: JsonRecord, key: string, stage: string): string {
  const value = response[key];
  if (typeof value !== "string" || !value) {
    throw new Error(`${stage} returned no ${key}.`);
  }
  return value;
}

function assertHttpsVerificationUri(value: string): void {
  let url: URL;
  try {
    url = new URL(value);
  } catch (error) {
    throw new Error("Microsoft device authorization returned an invalid verification URL.", {
      cause: error,
    });
  }
  if (url.protocol !== "https:") {
    throw new Error("Microsoft device authorization verification URLs must use HTTPS.");
  }
}

function optionalString(response: JsonRecord, key: string): string | undefined {
  const value = response[key];
  return typeof value === "string" && value ? value : undefined;
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function constantTimeEquals(left: string, right: string): boolean {
  const leftBytes = Buffer.from(left);
  const rightBytes = Buffer.from(right);
  return leftBytes.length === rightBytes.length && timingSafeEqual(leftBytes, rightBytes);
}
