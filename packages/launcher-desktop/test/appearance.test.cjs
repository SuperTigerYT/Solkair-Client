const assert = require("node:assert/strict");
const { mkdtemp, rm } = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const { AppearancePresetStore } = require("../dist-electron/appearancePresets");
const { MinecraftAppearance } = require("../dist-electron/minecraftAppearance");
const { SkinService } = require("../dist-electron/skinService");

const skin = Buffer.from("skin-png");
const cape = Buffer.from("cape-png");
const validateSkin = (data) => { if (!data.equals(skin)) throw new Error("Invalid skin"); };
const validateCape = (data) => { if (!data.equals(cape)) throw new Error("Invalid cape"); };
const id = "0123456789abcdef0123456789abcdef";
const texture = `http://textures.minecraft.net/texture/${"a".repeat(64)}`;

test("persists separate presets, selections and deletions", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "solkair-appearance-"));
  try {
    const store = new AppearancePresetStore(directory, validateSkin, validateCape);
    const [first, second] = await Promise.all([
      store.add("skins", "Skin", skin, "slim"),
      store.add("capes", "Cape", cape),
    ]);
    assert.equal(first.skins.length, 1);
    assert.equal(second.capes.length, 1);
    assert.equal(second.activeSkinId, first.skins[0].id);
    assert.equal(second.activeCapeId, second.capes[0].id);
    await store.select("capes", null);
    const reopened = new AppearancePresetStore(directory, validateSkin, validateCape);
    assert.equal((await reopened.list()).activeCapeId, null);
    await reopened.select("capes", "profile");
    const afterRemoval = await reopened.remove("skins", first.skins[0].id);
    assert.equal(afterRemoval.activeSkinId, null);
    assert.equal(afterRemoval.activeCapeId, "profile");
    assert.throws(() => reopened.add("capes", "Bad", skin), /Invalid cape/);
    await assert.rejects(reopened.select("skins", "missing"), /not found/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("renames a selected preset without changing its content or selection", async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "solkair-rename-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const store = new AppearancePresetStore(directory, validateSkin, validateCape);
  const original = await store.add("skins", "Original", skin, "slim");
  const id = original.activeSkinId;
  const renamed = await store.rename("skins", id, "  New name  ");
  assert.equal(renamed.skins[0].name, "New name");
  assert.equal(renamed.skins[0].dataUrl, original.skins[0].dataUrl);
  assert.equal(renamed.skins[0].model, "slim");
  assert.equal(renamed.activeSkinId, id);
  assert.equal((await new AppearancePresetStore(directory, validateSkin, validateCape).list()).skins[0].name, "New name");
  await assert.rejects(store.rename("skins", id, " "), /invalid/);
  await assert.rejects(store.rename("capes", id, "Missing"), /not found/);
});

test("caches the official cape and rejects untrusted cape URLs", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "solkair-cape-"));
  let capeUrl = texture;
  const fetcher = async (url) => {
    if (String(url).includes("sessionserver")) {
      const value = Buffer.from(JSON.stringify({ textures: { SKIN: { url: texture }, CAPE: { url: capeUrl } } })).toString("base64");
      return new Response(JSON.stringify({ properties: [{ name: "textures", value }] }));
    }
    return new Response(String(url).includes("a".repeat(64)) ? skin : cape);
  };
  const distinctCapeUrl = `http://textures.minecraft.net/texture/${"b".repeat(64)}`;
  capeUrl = distinctCapeUrl;
  try {
    const service = new SkinService(directory, validateSkin, fetcher, validateCape);
    const fetched = await service.getSkin(id, true);
    assert.equal(fetched.capeDataUrl, `data:image/png;base64,${cape.toString("base64")}`);
    const offline = new SkinService(directory, validateSkin, async () => { throw new Error("offline"); }, validateCape);
    assert.deepEqual(await offline.getSkin(id), fetched);
    capeUrl = "https://example.com/texture/abc";
    await assert.rejects(service.getSkin(id, true), /invalid skin texture URL/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("uploads skins with POST and permits only owned official capes", async () => {
  const calls = [];
  const owned = "12345678-1234-1234-1234-123456789abc";
  const api = new MinecraftAppearance(async (url, init) => {
    calls.push({ url, init });
    if (String(url).endsWith("/minecraft/profile")) {
      return new Response(JSON.stringify({ capes: [{ id: owned, alias: "Cape", state: "INACTIVE" }] }));
    }
    return new Response(null, { status: 204 });
  });
  await api.uploadSkin("test-token", skin, "slim");
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.body.get("variant"), "slim");
  assert.equal(calls[0].init.body.get("file").type, "image/png");
  await api.setCape("test-token", owned);
  assert.equal(calls[2].init.method, "PUT");
  assert.deepEqual(JSON.parse(calls[2].init.body), { capeId: owned });
  await assert.rejects(api.setCape("test-token", "00000000-0000-0000-0000-000000000000"), /does not own/);
  await api.setCape("test-token", null);
  assert.equal(calls.at(-1).init.method, "DELETE");
  assert.equal(calls.every((call) => call.init.redirect === "error"), true);
});

test("surfaces Minecraft profile failures without exposing the token", async () => {
  const api = new MinecraftAppearance(async () => new Response(null, { status: 403 }));
  await assert.rejects(api.listCapes("secret-token"), (error) =>
    /HTTP 403/.test(error.message) && !error.message.includes("secret-token"));
});
