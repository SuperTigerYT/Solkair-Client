const fs = require("node:fs");
const path = require("node:path");

const sourcePath = path.resolve(
  __dirname,
  "..",
  "..",
  "minecraft-client-mod",
  "build",
  "libs",
  "solkair-client-1.0.jar"
);
const targetDirectory = path.resolve(__dirname, "..", "resources", "client");
const targetPath = path.join(targetDirectory, "solkair-client-1.0.jar");

if (!fs.existsSync(sourcePath)) {
  throw new Error(`Built client mod not found: ${sourcePath}`);
}

fs.mkdirSync(targetDirectory, { recursive: true });
fs.copyFileSync(sourcePath, targetPath);
console.log(`Copied client mod to ${targetPath}`);
