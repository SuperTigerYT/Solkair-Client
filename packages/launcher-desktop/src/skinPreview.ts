function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not decode a skin PNG."));
    image.src = src;
  });
}

export async function compositeSkin(skin: PlayerSkin, overlays: SkinOverlay[]): Promise<HTMLCanvasElement> {
  const enabled = overlays.filter((overlay) => overlay.enabled);
  const [base, ...layers] = await Promise.all([skin.dataUrl, ...enabled.map((overlay) => overlay.dataUrl)].map(loadImage));
  const size = Math.max(base.width, ...layers.map((layer) => layer.width));
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Skin rendering is unavailable.");
  context.imageSmoothingEnabled = false;
  if (base.height * 2 === base.width) {
    context.drawImage(base, 0, 0, size, size / 2);
    const scale = size / 64;
    const mirror = (sx: number, sy: number, width: number, height: number, dx: number, dy: number): void => {
      context.save();
      context.translate((dx + width) * scale, dy * scale);
      context.scale(-1, 1);
      context.drawImage(base, sx * base.width / 64, sy * base.width / 64, width * base.width / 64, height * base.width / 64, 0, 0, width * scale, height * scale);
      context.restore();
    };
    for (const [source, destination] of [[0, 16], [40, 32]]) {
      mirror(source + 4, 16, 4, 4, destination + 4, 48);
      mirror(source + 8, 16, 4, 4, destination + 8, 48);
      mirror(source, 20, 4, 12, destination + 8, 52);
      mirror(source + 4, 20, 4, 12, destination + 4, 52);
      mirror(source + 8, 20, 4, 12, destination, 52);
      mirror(source + 12, 20, 4, 12, destination + 12, 52);
    }
  } else {
    context.drawImage(base, 0, 0, size, size);
  }
  layers.forEach((layer, index) => {
    context.globalAlpha = enabled[index].opacity;
    context.drawImage(layer, 0, 0, size, size);
  });
  context.globalAlpha = 1;
  return canvas;
}

export function renderSkinFront(skin: HTMLCanvasElement, target: HTMLCanvasElement, model: PlayerSkin["model"]): void {
  const zoom = 6;
  const scale = skin.width / 64;
  const arm = model === "slim" ? 3 : 4;
  target.width = 16 * zoom;
  target.height = 32 * zoom;
  const context = target.getContext("2d");
  if (!context) throw new Error("Skin rendering is unavailable.");
  context.imageSmoothingEnabled = false;
  const draw = (sx: number, sy: number, width: number, height: number, x: number, y: number): void => {
    context.drawImage(skin, sx * scale, sy * scale, width * scale, height * scale, x * zoom, y * zoom, width * zoom, height * zoom);
  };
  const rightArm = model === "slim" ? 1 : 0;
  draw(8, 8, 8, 8, 4, 0);
  draw(20, 20, 8, 12, 4, 8);
  draw(44, 20, arm, 12, rightArm, 8);
  draw(36, 52, arm, 12, 12, 8);
  draw(4, 20, 4, 12, 4, 20);
  draw(20, 52, 4, 12, 8, 20);
  draw(40, 8, 8, 8, 4, 0);
  draw(20, 36, 8, 12, 4, 8);
  draw(44, 36, arm, 12, rightArm, 8);
  draw(52, 52, arm, 12, 12, 8);
  draw(4, 36, 4, 12, 4, 20);
  draw(4, 52, 4, 12, 8, 20);
}

export async function renderSkinBack(
  skin: HTMLCanvasElement,
  target: HTMLCanvasElement,
  model: PlayerSkin["model"],
  capeDataUrl: string | null
): Promise<void> {
  const cape = capeDataUrl ? await loadImage(capeDataUrl) : null;
  const zoom = 6;
  const scale = skin.width / 64;
  const arm = model === "slim" ? 3 : 4;
  target.width = 16 * zoom;
  target.height = 32 * zoom;
  const context = target.getContext("2d");
  if (!context) throw new Error("Skin rendering is unavailable.");
  context.imageSmoothingEnabled = false;
  const draw = (sx: number, sy: number, width: number, height: number, x: number, y: number): void => {
    context.drawImage(skin, sx * scale, sy * scale, width * scale, height * scale, x * zoom, y * zoom, width * zoom, height * zoom);
  };
  const leftArm = model === "slim" ? 1 : 0;
  draw(24, 8, 8, 8, 4, 0);
  draw(32, 20, 8, 12, 4, 8);
  draw(40 + arm, 52, arm, 12, leftArm, 8);
  draw(48 + arm, 20, arm, 12, 12, 8);
  draw(28, 52, 4, 12, 4, 20);
  draw(12, 20, 4, 12, 8, 20);
  draw(56, 8, 8, 8, 4, 0);
  draw(32, 36, 8, 12, 4, 8);
  draw(56 + arm, 52, arm, 12, leftArm, 8);
  draw(48 + arm, 36, arm, 12, 12, 8);
  draw(12, 52, 4, 12, 4, 20);
  draw(12, 36, 4, 12, 8, 20);
  if (cape) {
    const capeScale = cape.width / 64;
    context.drawImage(cape, capeScale, capeScale, 10 * capeScale, 16 * capeScale, 3 * zoom, 8 * zoom, 10 * zoom, 16 * zoom);
  }
}
