const assert = require("node:assert/strict");
const { test } = require("node:test");
const { MinecraftAuth } = require("../src/minecraftAuth");

test("verifies the Mojang profile and consumes the challenge", async () => {
  const requests = [];
  const auth = new MinecraftAuth({
    fetchImpl: async (url) => {
      requests.push(url);
      return {
        ok: true,
        status: 200,
        json: async () => ({ id: "0123456789ABCDEF0123456789ABCDEF", name: "Player" }),
      };
    },
  });
  const challenge = auth.issueChallenge();
  assert.deepEqual(await auth.verify("player", challenge), {
    userId: "0123456789abcdef0123456789abcdef",
    username: "Player",
  });
  assert.equal(requests[0].searchParams.get("serverId"), challenge);
  assert.equal(requests[0].searchParams.get("username"), "player");
  await assert.rejects(auth.verify("player", challenge), /invalid or expired/);
});

test("rejects expired and unverified challenges", async () => {
  let time = 0;
  const auth = new MinecraftAuth({
    now: () => time,
    challengeLifetimeMs: 100,
    fetchImpl: async () => ({ ok: false, status: 204 }),
  });
  const expired = auth.issueChallenge();
  time = 100;
  await assert.rejects(auth.verify("Player", expired), /invalid or expired/);
  const unverified = auth.issueChallenge();
  await assert.rejects(auth.verify("Player", unverified), /verification failed/);
  await assert.rejects(auth.verify("Player", unverified), /invalid or expired/);
});

test("rejects a response for a different or malformed profile", async () => {
  const auth = new MinecraftAuth({
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      json: async () => ({ id: "not-an-id", name: "SomeoneElse" }),
    }),
  });
  await assert.rejects(auth.verify("Player", auth.issueChallenge()), /invalid profile/);
});
