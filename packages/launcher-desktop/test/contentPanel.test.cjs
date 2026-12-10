const assert = require("node:assert/strict");
const { test } = require("node:test");
const { createServer } = require("vite");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

test("the mods library shows bundled mod credits in each launcher language", async (t) => {
  const server = await createServer({
    root: require("node:path").resolve(__dirname, ".."),
    server: { middlewareMode: true, hmr: false },
    appType: "custom",
  });
  t.after(() => server.close());
  const { ContentPanel } = await server.ssrLoadModule("/src/components/ContentPanel.tsx");
  for (const locale of ["en", "es", "ja", "zh-SG", "fr", "nl"]) {
    const props = {
      activeTab: "mods", locale, gameVersion: "26.4", modLoader: "fabric",
      content: { modpacks: [], resourcePacks: [] }, loading: false, busy: false,
      progress: null, message: null,
    };
    const html = renderToStaticMarkup(React.createElement(ContentPanel, props));
    for (const credit of ["Solkair Client Mod", "Wick", "MIT", "Fabric API", "FabricMC contributors", "Apache-2.0"]) {
      assert.ok(html.includes(credit), `${locale}: missing ${credit}`);
    }
    assert.match(html, /bundled-mods-title/);
    const otherTab = renderToStaticMarkup(React.createElement(ContentPanel, { ...props, activeTab: "resourcepack" }));
    assert.doesNotMatch(otherTab, /bundled-mods-title/);
  }
});

test("integration and playlist controls render in the chosen language", async (t) => {
  const server = await createServer({
    root: require("node:path").resolve(__dirname, ".."),
    server: { middlewareMode: true, hmr: false },
    appType: "custom",
  });
  t.after(() => server.close());
  const { IntegrationsPanel } = await server.ssrLoadModule("/src/components/IntegrationsPanel.tsx");
  const expected = {
    en: ["Integrations", "Playlist vinyls", "Connect Spotify"],
    es: ["Integraciones", "Vinilos de listas", "Conectar Spotify"],
    ja: ["連携", "プレイリストのレコード", "Spotifyに接続"],
    "zh-SG": ["集成", "播放列表唱片", "连接 Spotify"],
    fr: ["Intégrations", "Vinyles de playlists", "Connecter Spotify"],
    nl: ["Integraties", "Afspeellijstvinyls", "Spotify verbinden"],
  };
  for (const [locale, phrases] of Object.entries(expected)) {
    const snapshot = { discord: { status: "connecting" }, spotify: { configured: true, connected: false } };
    const html = renderToStaticMarkup(React.createElement(IntegrationsPanel, { locale, snapshot, busy: false }));
    for (const phrase of phrases) assert.ok(html.includes(phrase), `${locale}: missing ${phrase}`);
  }
});

test("development history uses the selected language without changing English", async (t) => {
  const server = await createServer({
    root: require("node:path").resolve(__dirname, ".."),
    server: { middlewareMode: true, hmr: false },
    appType: "custom",
  });
  t.after(() => server.close());
  const { progressUpdates, getProgressSummary } = await server.ssrLoadModule("/src/progressUpdates.ts");
  for (const update of progressUpdates) {
    assert.equal(getProgressSummary(update, "en"), update.summary);
    for (const locale of ["es", "ja", "zh-SG", "fr", "nl"]) {
      const localized = getProgressSummary(update, locale);
      assert.equal(typeof localized, "string", `${locale}: ${update.version}`);
      assert.notEqual(localized, update.summary, `${locale}: ${update.version}`);
    }
  }
});

test("localized status messages keep player, server, version and file details", async (t) => {
  const server = await createServer({
    root: require("node:path").resolve(__dirname, ".."),
    server: { middlewareMode: true, hmr: false },
    appType: "custom",
  });

  t.after(() => server.close());
  const { getAppStatusMessages } = await server.ssrLoadModule("/src/components/appStatusMessages.ts");
  for (const locale of ["en", "es", "ja", "zh-SG", "fr", "nl"]) {
    const text = getAppStatusMessages(locale);
    assert.ok(text.requestSent("Alex").includes("Alex"));
    assert.ok(text.serverChanged("Alex").includes("Alex"));
    assert.ok(text.startedToJoin("26.4", "example.net").includes("26.4"));
    assert.ok(text.startedToJoin("26.4", "example.net").includes("example.net"));
    assert.ok(text.imported("pack.zip").includes("pack.zip"));
  }
});

test("game and content progress labels translate known stages and preserve details", async (t) => {
  const server = await createServer({
    root: require("node:path").resolve(__dirname, ".."),
    server: { middlewareMode: true, hmr: false },
    appType: "custom",
  });
  t.after(() => server.close());
  const { getGameProgressLabel, getContentProgressLabel } = await server.ssrLoadModule("/src/components/progressMessages.ts");
  const assets = {
    en: "Downloading assets", es: "Descargando recursos", ja: "アセットをダウンロード中",
    "zh-SG": "正在下载资源", fr: "Téléchargement des ressources", nl: "Assets downloaden",
  };
  for (const [locale, label] of Object.entries(assets)) {
    assert.equal(getGameProgressLabel(locale, "assets"), label);
    for (const stage of ["assets-copy", "natives", "classes", "classes-custom", "classes-maven-custom"]) {
      assert.notEqual(getGameProgressLabel(locale, stage), stage, `${locale}: ${stage}`);
    }
    assert.ok(getContentProgressLabel(locale, "Downloading test.jar").includes("test.jar"));
    if (locale !== "en") assert.notEqual(getContentProgressLabel(locale, "Installation complete"), "Installation complete");
    assert.equal(getGameProgressLabel(locale, "unrecognized-stage"), "unrecognized-stage");
    assert.equal(getContentProgressLabel(locale, "unrecognized-stage"), "unrecognized-stage");
  }
});

test("skin controls and errors use the selected language", async (t) => {
  const server = await createServer({
    root: require("node:path").resolve(__dirname, ".."),
    server: { middlewareMode: true, hmr: false },
    appType: "custom",
  });
  t.after(() => server.close());
  const { SkinPanel, SkinPreview } = await server.ssrLoadModule("/src/components/SkinPanel.tsx");
  const { formatSkinError } = await server.ssrLoadModule("/src/components/skinMessages.ts");
  const { getAppErrorMessages } = await server.ssrLoadModule("/src/components/appErrorMessages.ts");
  const { formatError } = await server.ssrLoadModule("/src/i18n.ts");
  assert.equal(formatError("Localized failure.", new Error("EACCES")), "Localized failure. EACCES");
  assert.equal(formatError("Localized failure.", "network error"), "Localized failure. network error");
  assert.equal(formatError("Localized failure.", null), "Localized failure.");
  assert.equal(formatError("Localized failure.", new Error("Localized failure.")), "Localized failure.");
  const previews = {
    en: "Preview skin", es: "Vista previa del aspecto", ja: "スキンをプレビュー",
    "zh-SG": "预览皮肤", fr: "Aperçu du skin", nl: "Skinvoorbeeld",
  };
  const overlays = {
    en: ["Enable LayerOne", "Move LayerOne up", "Move LayerOne down", "Remove LayerOne", "Opacity for LayerOne"],
    es: ["Activar LayerOne", "Subir LayerOne", "Bajar LayerOne", "Quitar LayerOne", "Opacidad de LayerOne"],
    ja: ["LayerOneを有効にする", "LayerOneを上に移動", "LayerOneを下に移動", "LayerOneを削除", "LayerOneの不透明度"],
    "zh-SG": ["启用 LayerOne", "上移 LayerOne", "下移 LayerOne", "移除 LayerOne", "LayerOne 的不透明度"],
    fr: ["Activer LayerOne", "Monter LayerOne", "Descendre LayerOne", "Retirer LayerOne", "Opacité de LayerOne"],
    nl: ["LayerOne inschakelen", "LayerOne omhoog verplaatsen", "LayerOne omlaag verplaatsen", "LayerOne verwijderen", "Dekking van LayerOne"],
  };
  for (const [locale, label] of Object.entries(previews)) {
    const previewProps = { canvas: {}, model: "classic", name: "Alex", locale };
    const preview = renderToStaticMarkup(React.createElement(SkinPreview, previewProps));
    assert.ok(preview.includes(`aria-label="Alex · ${label}"`), locale);
    const unnamed = renderToStaticMarkup(React.createElement(SkinPreview, { ...previewProps, name: "" }));
    assert.ok(unnamed.includes(`aria-label="${label}"`), locale);
    const props = { locale, skin: null, canvas: null, overlays: [{ id: "1", name: "LayerOne", enabled: true, opacity: 1 }], busy: false, error: null };
    const html = renderToStaticMarkup(React.createElement(SkinPanel, props));
    for (const overlayLabel of overlays[locale]) assert.ok(html.includes(`aria-label="${overlayLabel}"`), `${locale}: ${overlayLabel}`);
    for (const operation of ["appearance", "export", "loadPresets", "renderPreset", "renderCape"]) {
      const message = formatSkinError(locale, operation, new Error("EACCES: test.png"));
      assert.ok(message.includes("EACCES: test.png"), `${locale}: ${operation}`);
      if (locale !== "en") assert.notEqual(message, formatSkinError("en", operation, new Error("EACCES: test.png")));
    }
    assert.ok(formatSkinError(locale, "export", "connection lost").includes("connection lost"));
    const appErrors = getAppErrorMessages(locale);
    for (const [key, description] of Object.entries(appErrors)) {
      assert.ok(formatError(description, new Error("EACCES")).includes("EACCES"), `${locale}: ${key}`);
      if (locale !== "en") assert.notEqual(description, getAppErrorMessages("en")[key], `${locale}: ${key}`);
    }
  }
});
