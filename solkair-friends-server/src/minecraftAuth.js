const { randomBytes } = require("node:crypto");

const USERNAME_PATTERN = /^[A-Za-z0-9_]{1,16}$/;
const PROFILE_ID_PATTERN = /^[a-f0-9]{32}$/i;

class MinecraftAuth {
  constructor({ fetchImpl = fetch, now = Date.now, challengeLifetimeMs = 60_000 } = {}) {
    this.fetch = fetchImpl;
    this.now = now;
    this.challengeLifetimeMs = challengeLifetimeMs;
    this.challenges = new Map();
  }

  issueChallenge() {
    const now = this.now();
    for (const [challenge, expiresAt] of this.challenges) {
      if (expiresAt <= now) this.challenges.delete(challenge);
    }
    if (this.challenges.size >= 10000) {
      throw new Error("Too many pending authentication challenges.");
    }
    const challenge = randomBytes(20).toString("hex");
    this.challenges.set(challenge, now + this.challengeLifetimeMs);
    return challenge;
  }

  async verify(username, challenge) {
    if (typeof username !== "string" || !USERNAME_PATTERN.test(username)) {
      throw new Error("Invalid Minecraft username.");
    }
    if (typeof challenge !== "string") {
      throw new Error("Invalid authentication challenge.");
    }
    const expiresAt = this.challenges.get(challenge);
    this.challenges.delete(challenge);
    if (expiresAt === undefined || expiresAt <= this.now()) {
      throw new Error("Authentication challenge is invalid or expired.");
    }

    const url = new URL("https://sessionserver.mojang.com/session/minecraft/hasJoined");
    url.searchParams.set("username", username);
    url.searchParams.set("serverId", challenge);
    const response = await this.fetch(url, { signal: AbortSignal.timeout(10_000) });
    if (response.status === 204 || response.status === 404) {
      throw new Error("Minecraft session verification failed.");
    }
    if (!response.ok) {
      throw new Error(`Minecraft session service returned HTTP ${response.status}.`);
    }
    const profile = await response.json();
    if (
      typeof profile !== "object" || profile === null ||
      typeof profile.id !== "string" || !PROFILE_ID_PATTERN.test(profile.id) ||
      typeof profile.name !== "string" || !USERNAME_PATTERN.test(profile.name) ||
      profile.name.toLowerCase() !== username.toLowerCase()
    ) {
      throw new Error("Minecraft session service returned an invalid profile.");
    }
    return { userId: profile.id.toLowerCase(), username: profile.name };
  }
}

module.exports = { MinecraftAuth };
