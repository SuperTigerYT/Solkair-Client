import type { SkinModel } from "./skinService";

export interface OwnedCape {
  id: string;
  name: string;
  active: boolean;
}

export class MinecraftAppearance {
  constructor(private readonly fetcher: typeof fetch = fetch) {}

  async listCapes(token: string): Promise<OwnedCape[]> {
    const response = await this.request(token, "/minecraft/profile", { method: "GET" });
    const profile: unknown = await response.json();
    if (!profile || typeof profile !== "object" || !("capes" in profile) || !Array.isArray(profile.capes)) {
      throw new Error("Minecraft returned an invalid cape list.");
    }
    return profile.capes.map((cape: unknown) => {
      if (!cape || typeof cape !== "object" || !("id" in cape) || typeof cape.id !== "string" ||
          !/^[0-9a-f-]{32,36}$/i.test(cape.id) || !("state" in cape) ||
          (cape.state !== "ACTIVE" && cape.state !== "INACTIVE")) {
        throw new Error("Minecraft returned an invalid cape.");
      }
      return {
        id: cape.id,
        name: "alias" in cape && typeof cape.alias === "string" ? cape.alias : "Minecraft cape",
        active: cape.state === "ACTIVE",
      };
    });
  }

  async uploadSkin(token: string, png: Buffer, model: SkinModel): Promise<void> {
    const form = new FormData();
    form.append("variant", model);
    form.append("file", new Blob([new Uint8Array(png)], { type: "image/png" }), "skin.png");
    await this.request(token, "/minecraft/profile/skins", { method: "POST", body: form });
  }

  async setCape(token: string, id: string | null): Promise<void> {
    if (id !== null) {
      const capes = await this.listCapes(token);
      if (!capes.some((cape) => cape.id === id)) throw new Error("This Minecraft account does not own that cape.");
    }
    await this.request(token, "/minecraft/profile/capes/active", id === null
      ? { method: "DELETE" }
      : { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ capeId: id }) });
  }

  private async request(token: string, endpoint: string, init: RequestInit): Promise<Response> {
    if (!token) throw new Error("Minecraft authentication is unavailable.");
    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${token}`);
    const response = await this.fetcher(`https://api.minecraftservices.com${endpoint}`, {
      ...init, headers, signal: AbortSignal.timeout(15000), redirect: "error",
    });
    if (!response.ok) throw new Error(`Minecraft profile request failed (HTTP ${response.status}).`);
    return response;
  }
}
