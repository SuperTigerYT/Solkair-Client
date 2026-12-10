export function parseMinecraftServerAddress(
  value: unknown
): { address: string; port: number } {
  if (typeof value !== "string") {
    throw new Error("Enter a valid Minecraft server address.");
  }
  const input = value.trim();
  if (!input || input.length > 255 || /[\s/\\]/.test(input)) {
    throw new Error("Enter a valid Minecraft server address.");
  }

  let address = input;
  let port = 25565;
  if (input.startsWith("[")) {
    const match = input.match(/^\[([0-9a-fA-F:.]+)\](?::(\d+))?$/);
    if (!match || !match[1].includes(":")) {
      throw new Error("Enter a valid Minecraft server address.");
    }
    address = match[1];
    if (match[2]) port = Number(match[2]);
  } else {
    const colonCount = (input.match(/:/g) ?? []).length;
    if (colonCount === 1) {
      const separator = input.lastIndexOf(":");
      address = input.slice(0, separator);
      const portValue = input.slice(separator + 1);
      if (!/^\d+$/.test(portValue)) {
        throw new Error("Enter a valid Minecraft server address.");
      }
      port = Number(portValue);
    } else if (colonCount > 1 && !/^[0-9a-fA-F:.]+$/.test(input)) {
      throw new Error("Enter a valid Minecraft server address.");
    } else if (colonCount === 0 && !/^[\p{L}\p{N}._-]+$/u.test(input)) {
      throw new Error("Enter a valid Minecraft server address.");
    }
  }

  if (!address || address.length > 253 || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("Enter a valid Minecraft server address.");
  }
  return { address, port };
}
