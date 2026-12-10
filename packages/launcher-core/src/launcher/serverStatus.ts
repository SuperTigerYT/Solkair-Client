import { createConnection } from "node:net";

const STATUS_TIMEOUT_MS = 3500;
const MAX_STATUS_PACKET_BYTES = 64 * 1024;

export interface MinecraftServerStatus {
  online: boolean;
  latencyMs?: number;
  playersOnline?: number;
  playersMax?: number;
  version?: string;
  description?: string;
  error?: string;
}

interface MinecraftStatusResponse {
  version?: { name?: unknown };
  players?: { online?: unknown; max?: unknown };
  description?: unknown;
}

export function pingMinecraftServer(address: string, port: number): Promise<MinecraftServerStatus> {
  if (!address || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("A valid Minecraft server address and port are required.");
  }

  return new Promise((resolve) => {
    const startedAt = Date.now();
    const socket = createConnection({ host: address, port });
    let responseBuffer = Buffer.alloc(0);
    let settled = false;
    const finish = (status: MinecraftServerStatus): void => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(status);
    };

    socket.setTimeout(STATUS_TIMEOUT_MS, () =>
      finish({ online: false, error: "Connection timed out." })
    );
    socket.once("error", (error) =>
      finish({ online: false, error: getNetworkErrorMessage(error) })
    );
    socket.once("end", () =>
      finish({ online: false, error: "Server closed the connection before sending a status." })
    );
    socket.once("connect", () => {
      socket.write(createHandshake(address, port));
      socket.write(Buffer.from([1, 0]));
    });
    socket.on("data", (chunk: Buffer) => {
      responseBuffer = Buffer.concat([responseBuffer, chunk]);
      if (responseBuffer.length > MAX_STATUS_PACKET_BYTES) {
        finish({ online: false, error: "Server status response was too large." });
        return;
      }

      let packetLength: { value: number; byteLength: number } | null;
      try {
        packetLength = readVarInt(responseBuffer, 0);
      } catch (error) {
        finish({
          online: false,
          error: error instanceof Error ? error.message : "Server returned an invalid packet.",
        });
        return;
      }
      if (!packetLength) return;
      const packetStart = packetLength.byteLength;
      if (responseBuffer.length < packetStart + packetLength.value) return;

      try {
        const packet = responseBuffer.subarray(packetStart, packetStart + packetLength.value);
        const packetId = readVarInt(packet, 0);
        if (!packetId || packetId.value !== 0) {
          finish({ online: false, error: "Server returned an unexpected status packet." });
          return;
        }
        const jsonLength = readVarInt(packet, packetId.byteLength);
        if (!jsonLength) throw new Error("Server status JSON length is incomplete.");
        const jsonStart = packetId.byteLength + jsonLength.byteLength;
        const jsonEnd = jsonStart + jsonLength.value;
        if (jsonEnd > packet.length) throw new Error("Server status JSON is incomplete.");
        const payload = JSON.parse(packet.subarray(jsonStart, jsonEnd).toString("utf8")) as unknown;
        finish(parseStatus(payload, Date.now() - startedAt));
      } catch (error) {
        finish({
          online: false,
          error: error instanceof Error ? error.message : "Server returned invalid status data.",
        });
      }
    });
  });
}

function createHandshake(address: string, port: number): Buffer {
  const host = Buffer.from(address, "utf8");
  const hostLength = encodeVarInt(host.length);
  const body = Buffer.concat([
    Buffer.from([0]),
    encodeVarInt(47),
    hostLength,
    host,
    Buffer.from([(port >> 8) & 0xff, port & 0xff]),
    Buffer.from([1]),
  ]);
  return Buffer.concat([encodeVarInt(body.length), body]);
}

function parseStatus(value: unknown, latencyMs: number): MinecraftServerStatus {
  if (!isRecord(value)) throw new Error("Server returned invalid status data.");
  const response = value as MinecraftStatusResponse;
  const version = isRecord(response.version) ? response.version.name : undefined;
  const players = isRecord(response.players) ? response.players : undefined;
  const online = players?.online;
  const max = players?.max;
  return {
    online: true,
    latencyMs,
    ...(typeof online === "number" ? { playersOnline: online } : {}),
    ...(typeof max === "number" ? { playersMax: max } : {}),
    ...(typeof version === "string" ? { version } : {}),
    ...(response.description !== undefined
      ? { description: flattenDescription(response.description) }
      : {}),
  };
}

function flattenDescription(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(flattenDescription).join("");
  if (!isRecord(value)) return "";
  const text = typeof value.text === "string" ? value.text : "";
  const extra = Array.isArray(value.extra) ? value.extra.map(flattenDescription).join("") : "";
  return `${text}${extra}`.replace(/\s+/g, " ").trim().slice(0, 180);
}

function readVarInt(buffer: Buffer, offset: number): { value: number; byteLength: number } | null {
  let value = 0;
  let position = 0;
  for (let index = 0; index < 5; index += 1) {
    if (offset + index >= buffer.length) return null;
    const currentByte = buffer[offset + index];
    value |= (currentByte & 0x7f) << position;
    if ((currentByte & 0x80) === 0) {
      if (value < 0 || value > MAX_STATUS_PACKET_BYTES) {
        throw new Error("Server status packet has an invalid length.");
      }
      return { value, byteLength: index + 1 };
    }
    position += 7;
  }
  throw new Error("Server status packet contains an invalid VarInt.");
}

function encodeVarInt(value: number): Buffer {
  const bytes: number[] = [];
  let remaining = value;
  do {
    let byte = remaining & 0x7f;
    remaining >>>= 7;
    if (remaining !== 0) byte |= 0x80;
    bytes.push(byte);
  } while (remaining !== 0);
  return Buffer.from(bytes);
}

function getNetworkErrorMessage(error: NodeJS.ErrnoException): string {
  if (error.code === "ECONNREFUSED") return "Connection refused.";
  if (error.code === "ENOTFOUND") return "Server hostname could not be resolved.";
  if (error.code === "EHOSTUNREACH" || error.code === "ENETUNREACH") return "Server is unreachable.";
  return error.message || "Could not connect to this server.";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
