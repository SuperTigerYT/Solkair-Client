import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import AdmZip from 'adm-zip';

export class BackupManager {
  async createBackup(
    instanceDir: string,
    backupDir: string,
    instanceId: string,
    scopes: string[], // e.g., ['saves', 'config', 'mods', 'resourcepacks', 'shaderpacks']
    compress: boolean
  ): Promise<{ filePath: string; sizeBytes: number; sha256: string }> {
    await fs.promises.mkdir(backupDir, { recursive: true });
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filePath = path.join(backupDir, `${instanceId}_${timestamp}.zip`);

    const zip = new AdmZip();
    for (const scope of scopes) {
      const target = path.join(instanceDir, scope);
      if (fs.existsSync(target)) {
        zip.addLocalFolder(target, scope);
      }
    }

    // Include instance metadata
    const optionsTxt = path.join(instanceDir, 'options.txt');
    if (fs.existsSync(optionsTxt)) {
      zip.addLocalFile(optionsTxt);
    }

    await new Promise<void>((resolve, reject) => {
      zip.writeZip(filePath, (error) => (error ? reject(error) : resolve()));
    });

    const stats = await fs.promises.stat(filePath);
    const sha256 = await this.hashFile(filePath);

    return { filePath, sizeBytes: stats.size, sha256 };
  }

  async verifyAndRestore(
    backupFilePath: string,
    expectedSha256: string,
    targetInstanceDir: string,
    overwriteConfirmed: boolean
  ): Promise<void> {
    const actualSha256 = await this.hashFile(backupFilePath);
    if (actualSha256 !== expectedSha256) {
      throw new Error('Backup integrity check failed: SHA-256 checksum mismatch. Aborting restore.');
    }

    const savesDir = path.join(targetInstanceDir, 'saves');
    if (fs.existsSync(savesDir) && !overwriteConfirmed) {
      throw new Error('CONFIRMATION_REQUIRED: Existing worlds detected in target instance.');
    }

    const zip = new AdmZip(backupFilePath);
    zip.extractAllTo(targetInstanceDir, true);
  }

  private hashFile(filePath: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const hash = crypto.createHash('sha256');
      const stream = fs.createReadStream(filePath);
      stream.on('data', (d) => hash.update(d));
      stream.on('end', () => resolve(hash.digest('hex')));
      stream.on('error', reject);
    });
  }
}