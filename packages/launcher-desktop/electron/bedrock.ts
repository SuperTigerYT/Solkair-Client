import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const APP_ID_PATTERN = /^Microsoft\.MinecraftUWP_[A-Za-z0-9]+![A-Za-z0-9._-]+$/;
const FIND_APP_SCRIPT = [
  "$ErrorActionPreference = 'Stop'",
  "$package = Get-AppxPackage -Name 'Microsoft.MinecraftUWP' | Sort-Object Version -Descending | Select-Object -First 1",
  "if ($null -eq $package) { exit 0 }",
  "$manifest = Get-AppxPackageManifest -Package $package",
  "$entry = @($manifest.Package.Applications.Application | Where-Object { $_.Id })",
  "if ($entry.Count -ne 1) { throw 'Minecraft for Windows has an unexpected application manifest.' }",
  "Write-Output ($package.PackageFamilyName + '!' + $entry[0].Id)",
].join("; ");

type ProcessRunner = (file: string, args: string[]) => Promise<string>;

const runProcess: ProcessRunner = async (file, args) => {
  const result = await execFileAsync(file, args, { timeout: 15_000, windowsHide: true });
  return result.stdout.trim();
};

export class BedrockIntegration {
  constructor(
    private readonly platform: NodeJS.Platform = process.platform,
    private readonly run: ProcessRunner = runProcess
  ) {}

  async isInstalled(): Promise<boolean> {
    return Boolean(await this.findAppId());
  }

  async launch(): Promise<void> {
    const appId = await this.findAppId();
    if (!appId) {
      throw new Error("Minecraft for Windows is not installed for this Windows account.");
    }
    await this.run("explorer.exe", [`shell:AppsFolder\\${appId}`]);
  }

  private async findAppId(): Promise<string | null> {
    if (this.platform !== "win32") {
      throw new Error("Minecraft for Windows is only available on Windows.");
    }
    const appId = await this.run("powershell.exe", [
      "-NoProfile", "-NonInteractive", "-Command", FIND_APP_SCRIPT,
    ]);
    if (!appId) return null;
    if (!APP_ID_PATTERN.test(appId)) {
      throw new Error("Minecraft for Windows returned an invalid application identifier.");
    }
    return appId;
  }
}
