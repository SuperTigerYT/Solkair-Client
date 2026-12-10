const { createHash } = require("node:crypto");
const { copyFile, mkdir, readFile, readdir, writeFile } = require("node:fs/promises");
const path = require("node:path");

const packageJson = require("../package.json");
const projectRoot = path.resolve(__dirname, "..", "..", "..");

function readManifestValue(manifest, key) {
  const match = manifest.match(new RegExp(`^${key}:\\s*(.+?)\\s*$`, "m"));
  if (!match) throw new Error(`latest.yml is missing ${key}.`);
  return match[1].replace(/^["']|["']$/g, "");
}

function readInstallerEntry(manifest, installerName) {
  let inFiles = false;
  let current = null;
  const entries = [];
  for (const line of manifest.split(/\r?\n/)) {
    if (/^files:\s*$/.test(line)) {
      inFiles = true;
      continue;
    }
    if (inFiles && /^\S/.test(line)) inFiles = false;
    if (!inFiles) continue;

    const url = line.match(/^\s+-\s+url:\s*(.*?)\s*$/);
    if (url) {
      current = { url: url[1], size: null };
      entries.push(current);
      continue;
    }
    if (!current) continue;
    const property = line.match(/^\s+(size):\s*(\d+)\s*$/);
    if (property) current.size = Number(property[2]);
  }
  const entry = entries.find(({ url }) => url === installerName);
  if (!entry || !Number.isSafeInteger(entry.size)) {
    throw new Error(`latest.yml is missing size metadata for ${installerName}.`);
  }
  return entry;
}

async function prepareReleaseAssets(inputDirectory, outputDirectory) {
  const input = path.resolve(inputDirectory);
  const output = path.resolve(outputDirectory);
  if (input === output) throw new Error("Release output must be separate from the build directory.");

  const manifest = await readFile(path.join(input, "latest.yml"), "utf8");
  const version = readManifestValue(manifest, "version");
  if (version !== packageJson.version) {
    throw new Error(`latest.yml version ${version} does not match package version ${packageJson.version}.`);
  }

  const installerName = readManifestValue(manifest, "path");
  if (!installerName || path.basename(installerName) !== installerName || !installerName.endsWith(".exe")) {
    throw new Error(`latest.yml contains an invalid installer path: ${installerName}`);
  }

  const entries = await readdir(input);
  const installerCandidates = entries.filter((entry) =>
    entry.endsWith(".exe") && (entry === installerName || entry === `Solkair Launcher Setup ${version}.exe`)
  );
  if (installerCandidates.length !== 1) {
    throw new Error(`Expected exactly one installer for ${version} in ${input}.`);
  }

  const blockmapName = `${installerName}.blockmap`;
  const blockmapSource = entries.includes(blockmapName)
    ? blockmapName
    : `${installerCandidates[0]}.blockmap`;
  if (!entries.includes(blockmapSource)) throw new Error(`Missing installer blockmap: ${blockmapSource}`);

  const installerPath = path.join(input, installerCandidates[0]);
  const installer = await readFile(installerPath);
  const expectedSize = readInstallerEntry(manifest, installerName).size;
  if (!Number.isSafeInteger(expectedSize) || installer.byteLength !== expectedSize) {
    throw new Error(`Installer size does not match latest.yml (${installer.byteLength} != ${expectedSize}).`);
  }
  const expectedSha512 = readManifestValue(manifest, "sha512");
  const actualSha512 = createHash("sha512").update(installer).digest("base64");
  if (actualSha512 !== expectedSha512) throw new Error("Installer SHA-512 does not match latest.yml.");

  await mkdir(output, { recursive: true });
  const assets = [
    { source: path.join(input, "latest.yml"), name: "latest.yml" },
    { source: installerPath, name: installerName },
    { source: path.join(input, blockmapSource), name: blockmapName },
  ];
  const checksums = [];
  for (const asset of assets) {
    const bytes = await readFile(asset.source);
    await copyFile(asset.source, path.join(output, asset.name));
    checksums.push(`${createHash("sha256").update(bytes).digest("hex")}  ${asset.name}`);
  }
  await writeFile(path.join(output, "SHA256SUMS.txt"), `${checksums.join("\n")}\n`, "utf8");
  return { version, output, assets: assets.map(({ name }) => name) };
}

if (require.main === module) {
  const input = process.argv[2] ? path.resolve(process.argv[2]) : path.join(projectRoot, "release");
  const output = process.argv[3]
    ? path.resolve(process.argv[3])
    : path.join(projectRoot, "release", "github-upload");
  prepareReleaseAssets(input, output)
    .then(({ version, output: destination, assets }) => {
      console.log(`Prepared v${version} GitHub Release assets in ${destination}:`);
      for (const asset of [...assets, "SHA256SUMS.txt"]) console.log(`- ${asset}`);
    })
    .catch((error) => {
      console.error(`Could not prepare release assets: ${error.message}`);
      process.exitCode = 1;
    });
}

module.exports = { prepareReleaseAssets };
