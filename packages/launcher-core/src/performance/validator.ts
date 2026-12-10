export interface ValidationResult {
  valid: boolean;
  warnings: string[];
  errors: string[];
  sanitizedArgs: string[];
}

const BLOCKED_EXPERIMENTAL_FLAGS = [
  "-XX:+UnlockExperimentalVMOptions",
  "-XX:+UnlockDiagnosticVMOptions",
  "-XX:+UseConcMarkSweepGC",
  "-Xincgc",
];

export function getRequiredJavaMajor(mcVersion: string): number {
  const parts = mcVersion.split(".").map(Number);
  const minor = parts[1] || 0;
  const patch = parts[2] || 0;

  if (minor <= 16) return 8;
  if (minor <= 19 || (minor === 20 && patch <= 4)) return 17;
  return 21;
}

export function validatePerformanceProfile(
  mcVersion: string,
  detectedJavaMajor: number,
  minRamMb: number,
  maxRamMb: number,
  rawJvmArgs: string
): ValidationResult {
  const warnings: string[] = [];
  const errors: string[] = [];
  const requiredJava = getRequiredJavaMajor(mcVersion);

  if (detectedJavaMajor !== requiredJava) {
    errors.push(
      `Minecraft ${mcVersion} requires Java ${requiredJava}, but Java ${detectedJavaMajor} is selected.`
    );
  }

  if (minRamMb > maxRamMb) {
    errors.push("Minimum RAM allocation cannot exceed Maximum RAM allocation.");
  }

  if (maxRamMb > 12288) {
    warnings.push("Allocating over 12GB RAM can increase Garbage Collection pause times.");
  }

  const tokens = rawJvmArgs.split(/\s+/).filter(Boolean);
  const sanitizedArgs: string[] = [];

  for (const token of tokens) {
    if (BLOCKED_EXPERIMENTAL_FLAGS.some((blocked) => token.startsWith(blocked))) {
      warnings.push(`Blocked unsafe or experimental JVM flag: ${token}`);
      continue;
    }

    if (!token.startsWith("-")) {
      warnings.push(`Ignored malformed JVM argument: ${token}`);
      continue;
    }

    sanitizedArgs.push(token);
  }

  return {
    valid: errors.length === 0,
    warnings,
    errors,
    sanitizedArgs,
  };
}
