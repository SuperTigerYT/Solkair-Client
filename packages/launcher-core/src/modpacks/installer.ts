import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import AdmZip = require('adm-zip');
import { pipeline } from 'node:stream/promises';

export interface ModrinthManifest {
  formatVersion: number;
  game: string;
  versionId: string;
  name: string;
  dependencies: {
    minecraft: string;
    'fabric-loader'?: string;
    forge?: string;
    neoforge?: string;
    'quilt-loader'?: string;
  };
  files: Array<{
    path: string;
    hashes: { sha512: string; sha1: string };
    env?: { client: 'required' | 'optional' | 'unsupported' };
    downloads: string[];
    fileSize: number;
  }>;
}

const DISALLOWED_EXTENSIONS = new Set(['.exe', '.bat', '.cmd', '.ps1', '.vbs', '.msi', '.dll', '.sh']);

export class ModpackInstaller {
  async installMrpack(
    mrpackPath: string,
    instanceDir: string,
    onProgress: (stage: string, percent: number) => void
  ): Promise<ModrinthManifest> {
    const zip = new AdmZip(mrpackPath);
    const indexEntry = zip.getEntry('modrinth.index.json');
    if (!indexEntry) throw new Error('Invalid .mrpack: missing modrinth.index.json');

    const manifest: ModrinthManifest = JSON.parse(indexEntry.getData().toString('utf8'));
    await fs.promises.mkdir(instanceDir, { recursive: true });

    // 1. Download & verify external files
    const clientFiles = manifest.files.filter((f) => f.env?.client !== 'unsupported');
    for (let i = 0; i < clientFiles.length; i++) {
      const file = clientFiles[i];
      const targetPath = this.resolveSafePath(instanceDir, file.path);
      await fs.promises.mkdir(path.dirname(targetPath), { recursive: true });

      await this.downloadAndVerify(file.downloads, targetPath, file.hashes.sha512);
      onProgress(`Downloading ${path.basename(file.path)}`, Math.round(((i + 1) / clientFiles.length) * 80));
    }

    // 2. Extract safe overrides
    for (const entry of zip.getEntries()) {
      if (entry.isDirectory) continue;
      if (entry.entryName.startsWith('overrides/') || entry.entryName.startsWith('client-overrides/')) {
        const relative = entry.entryName.replace(/^(client-)?overrides\//, '');
        if (!relative) continue;

        const targetPath = this.resolveSafePath(instanceDir, relative);
        await fs.promises.mkdir(path.dirname(targetPath), { recursive: true });
        await fs.promises.writeFile(targetPath, entry.getData());
      }
    }

    onProgress('Installation complete', 100);
    return manifest;
  }

  private resolveSafePath(baseDir: string, relativePath: string): string {
    const ext = path.extname(relativePath).toLowerCase();
    if (DISALLOWED_EXTENSIONS.has(ext)) {
      throw new Error(`Security violation: blocked executable file in modpack (${relativePath})`);
    }
    const resolvedBase = path.resolve(baseDir);
    const resolvedTarget = path.resolve(baseDir, relativePath);
    if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
      throw new Error(`Security violation: Zip-Slip path traversal detected (${relativePath})`);
    }
    return resolvedTarget;
  }

  private async downloadAndVerify(urls: string[], dest: string, expectedSha512: string): Promise<void> {
    for (const url of urls) {
      try {
        const res = await fetch(url);
        if (!res.ok || !res.body) continue;

        const tempDest = `${dest}.tmp`;
        await pipeline(res.body as unknown as NodeJS.ReadableStream, fs.createWriteStream(tempDest));

        const actualHash = await this.computeSha512(tempDest);
        if (actualHash !== expectedSha512) {
          await fs.promises.unlink(tempDest);
          throw new Error(`Checksum mismatch for ${path.basename(dest)}`);
        }

        await fs.promises.rename(tempDest, dest);
        return;
      } catch {
        // Fallback to next mirror URL
      }
    }
    throw new Error(`Failed to download verified file: ${path.basename(dest)}`);
  }

  private computeSha512(filePath: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const hash = crypto.createHash('sha512');
      const stream = fs.createReadStream(filePath);
      stream.on('data', (chunk) => hash.update(chunk));
      stream.on('end', () => resolve(hash.digest('hex')));
      stream.on('error', reject);
    });
  }
}