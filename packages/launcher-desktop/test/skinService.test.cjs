const assert = require("node:assert/strict");
const { mkdtemp, readFile, rmdir, unlink, writeFile } = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const { SkinService } = require("../dist-electron/skinService.js");

const ID = "0123456789abcdef0123456789abcdef";
const PNG = Buffer.from("png-fixture");
const validate = (data) => {
  if (!data.toString().startsWith("png-")) throw new Error("Invalid PNG");
};
const textureUrl = `http://textures.minecraft.net/texture/${"a".repeat(64)}`;

async function cleanup(directory) {
  for (const file of [
    path.join(directory, "skin-overlays.json"),
    path.join(directory, "cache", "skins", `${ID}.png`),
    path.join(directory, "cache", "skins", `${ID}.json`),
  ]) {
    try { await unlink(file); } catch (error) { if (error.code !== "ENOENT") throw error; }
  }
  for (const folder of [path.join(directory, "cache", "skins"), path.join(directory, "cache"), directory]) {
    try { await rmdir(folder); } catch (error) { if (error.code !== "ENOENT") throw error; }
  }
}

function profile(url = textureUrl) {
  return { properties: [{ name: "textures", value: Buffer.from(JSON.stringify({
    textures: { SKIN: { url, metadata: { model: "slim" } } },
  })).toString("base64") }] };
}

test("fetches a Mojang skin, preserves its model, and reuses the original PNG offline", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "solkair-skin-"));
  const requests = [];
  const service = new SkinService(directory, validate, async (url) => {
    requests.push(String(url));
    if (String(url).includes("api.mojang.com")) return new Response(JSON.stringify({ id: ID }));
    if (String(url).includes("sessionserver.mojang.com")) return new Response(JSON.stringify(profile()));
    assert.equal(String(url), textureUrl.replace("http:", "https:"));
    return new Response(PNG);
  });
  try {
    const [skin, concurrentSkin] = await Promise.all([
      service.getSkin("", false, "TestPlayer"),
      service.getSkin(ID),
    ]);
    assert.deepEqual(concurrentSkin, skin);
    assert.equal(skin.uuid, ID);
    assert.equal(skin.model, "slim");
    assert.equal(skin.dataUrl, `data:image/png;base64,${PNG.toString("base64")}`);
    assert.deepEqual(await readFile(path.join(directory, "cache", "skins", `${ID}.png`)), PNG);
    assert.deepEqual(await service.getSkin(ID), skin);
    assert.equal(requests.length, 3);
    await writeFile(path.join(directory, "cache", "skins", `${ID}.png`), "bad");
    await assert.rejects(service.getSkin(ID), /cached Minecraft skin is invalid/);
    assert.deepEqual(await service.getSkin(ID, true), skin);
  } finally {
    await cleanup(directory);
  }
});

test("rejects untrusted texture URLs before downloading them", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "solkair-skin-"));
  const requests = [];
  const service = new SkinService(directory, validate, async (url) => {
    requests.push(String(url));
    return new Response(JSON.stringify(profile("https://example.com/texture/abc")));
  });
  try {
    await assert.rejects(service.getSkin(ID), /invalid skin texture URL/);
    assert.equal(requests.length, 1);
    await assert.rejects(service.getSkin("../../escape"), /UUID is invalid/);
  } finally {
    await cleanup(directory);
  }
});

test("persists ordered overlays without changing the cached original", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "solkair-skin-"));
  const service = new SkinService(directory, validate, async (url) =>
    String(url).includes("sessionserver") ? new Response(JSON.stringify(profile())) : new Response(PNG)
  );
  try {
    await service.getSkin(ID);
    const [first, both] = await Promise.all([
      service.addOverlay("first.png", Buffer.from("png-first")),
      service.addOverlay("second.png", Buffer.from("png-second")),
    ]);
    assert.equal(first.length, 1);
    assert.equal(both.length, 2);
    const reordered = await service.updateOverlay(both[1].id, { move: "up", opacity: 0.5 });
    assert.deepEqual(reordered.map((item) => item.name), ["second.png", "first.png"]);
    assert.equal(reordered[0].opacity, 0.5);
    await service.updateOverlay(reordered[0].id, { enabled: false });
    const reloaded = await new SkinService(directory, validate).listOverlays();
    assert.equal(reloaded[0].enabled, false);
    await service.updateOverlay(reordered[0].id, { remove: true });
    assert.deepEqual(await readFile(path.join(directory, "cache", "skins", `${ID}.png`)), PNG);
    await assert.rejects(service.addOverlay("bad.png", Buffer.from("bad")), /Invalid PNG/);
  } finally {
    await cleanup(directory);
  }
});
