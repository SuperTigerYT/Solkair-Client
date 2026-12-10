import Database from "better-sqlite3";
import type { MinecraftSession } from "../auth/microsoftAuth";

export interface ActiveAccount {
  uuid: string;
  username: string;
  microsoftExpiresAt: number;
  skinUrl?: string;
  isDevTestProfile: boolean;
  playerNumber?: number;
}

interface SessionRow {
  uuid: string;
  username: string;
  encrypted_refresh_token: string;
  microsoft_expires_at: number;
  skin_url: string | null;
  player_number: number | null;
}

interface DevTestProfileRow {
  uuid: string;
  username: string;
}

const DEV_TEST_PROFILE = {
  uuid: "00000000000040008000000000000001",
  username: "SolkairDev",
  placeholderToken: "DEV_TEST_TOKEN_NOT_FOR_AUTH",
};

export class SqliteSessionRepository {
  private readonly database: Database.Database;

  constructor(databasePath: string) {
    this.database = new Database(databasePath);
    this.database.pragma("journal_mode = WAL");
    this.database.exec(`
      CREATE TABLE IF NOT EXISTS auth_sessions (
        uuid TEXT PRIMARY KEY,
        username TEXT NOT NULL,
        encrypted_refresh_token TEXT NOT NULL,
        microsoft_expires_at INTEGER NOT NULL,
        skin_url TEXT,
        player_number INTEGER,
        is_active INTEGER NOT NULL DEFAULT 1
      );
      CREATE UNIQUE INDEX IF NOT EXISTS auth_sessions_single_active
        ON auth_sessions(is_active) WHERE is_active = 1;
      CREATE TABLE IF NOT EXISTS dev_test_profiles (
        uuid TEXT PRIMARY KEY,
        username TEXT NOT NULL,
        placeholder_token TEXT NOT NULL,
        is_active INTEGER NOT NULL DEFAULT 0
      );
      CREATE UNIQUE INDEX IF NOT EXISTS dev_test_profiles_single_active
        ON dev_test_profiles(is_active) WHERE is_active = 1;
    `);
    try {
      this.database.exec("ALTER TABLE auth_sessions ADD COLUMN player_number INTEGER");
    } catch (error) {
      if (!(error instanceof Error) || !error.message.includes("duplicate column name")) throw error;
    }
  }

  setPlayerNumber(uuid: string, playerNumber: number): ActiveAccount {
    if (!Number.isInteger(playerNumber) || playerNumber < 1) throw new Error("Invalid player number.");
    this.database.prepare("UPDATE auth_sessions SET player_number = ? WHERE uuid = ?").run(playerNumber, uuid);
    const account = this.getActiveAccount();
    if (!account || account.uuid !== uuid) throw new Error("The signed-in account was not found.");
    return account;
  }

  saveActiveSession(
    session: MinecraftSession,
    encryptRefreshToken: (refreshToken: string) => string
  ): ActiveAccount {
    const encryptedRefreshToken = encryptRefreshToken(session.msRefreshToken);
    const save = this.database.transaction(() => {
      this.database.prepare("UPDATE auth_sessions SET is_active = 0").run();
      this.database.prepare("UPDATE dev_test_profiles SET is_active = 0").run();
      this.database.prepare(`
        INSERT INTO auth_sessions (
          uuid, username, encrypted_refresh_token, microsoft_expires_at, skin_url, is_active
        ) VALUES (?, ?, ?, ?, ?, 1)
        ON CONFLICT(uuid) DO UPDATE SET
          username = excluded.username,
          encrypted_refresh_token = excluded.encrypted_refresh_token,
          microsoft_expires_at = excluded.microsoft_expires_at,
          skin_url = excluded.skin_url,
          is_active = 1
      `).run(
        session.uuid,
        session.username,
        encryptedRefreshToken,
        session.msExpiresAt,
        session.skinUrl ?? null
      );
    });
    save();

    const account = this.getActiveAccount();
    if (!account) {
      throw new Error("The signed-in account was not saved to the database.");
    }
    return account;
  }

  activateDevTestProfile(): ActiveAccount {
    const activate = this.database.transaction(() => {
      this.database.prepare("UPDATE auth_sessions SET is_active = 0").run();
      this.database.prepare("UPDATE dev_test_profiles SET is_active = 0").run();
      this.database.prepare(`
        INSERT INTO dev_test_profiles (uuid, username, placeholder_token, is_active)
        VALUES (?, ?, ?, 1)
        ON CONFLICT(uuid) DO UPDATE SET
          username = excluded.username,
          placeholder_token = excluded.placeholder_token,
          is_active = 1
      `).run(
        DEV_TEST_PROFILE.uuid,
        DEV_TEST_PROFILE.username,
        DEV_TEST_PROFILE.placeholderToken
      );
    });
    activate();

    const account = this.getActiveAccount();
    if (!account?.isDevTestProfile) {
      throw new Error("The development test profile could not be activated.");
    }
    return account;
  }

  getActiveAccount(): ActiveAccount | null {
    const devTestProfile = this.database.prepare(`
      SELECT uuid, username
      FROM dev_test_profiles
      WHERE is_active = 1
      LIMIT 1
    `).get() as DevTestProfileRow | undefined;

    if (devTestProfile) {
      return {
        uuid: devTestProfile.uuid,
        username: devTestProfile.username,
        microsoftExpiresAt: 0,
        isDevTestProfile: true,
      };
    }

    const row = this.database.prepare(`
      SELECT uuid, username, microsoft_expires_at, skin_url, player_number
      FROM auth_sessions
      WHERE is_active = 1
      LIMIT 1
    `).get() as Omit<SessionRow, "encrypted_refresh_token"> | undefined;

    if (!row) return null;
    return {
      uuid: row.uuid,
      username: row.username,
      microsoftExpiresAt: row.microsoft_expires_at,
      skinUrl: row.skin_url ?? undefined,
      isDevTestProfile: false,
      ...(row.player_number === null ? {} : { playerNumber: row.player_number }),
    };
  }

  getActiveRefreshToken(
    decryptRefreshToken: (encryptedRefreshToken: string) => string
  ): string | null {
    const row = this.database.prepare(`
      SELECT encrypted_refresh_token
      FROM auth_sessions
      WHERE is_active = 1
      LIMIT 1
    `).get() as Pick<SessionRow, "encrypted_refresh_token"> | undefined;

    return row ? decryptRefreshToken(row.encrypted_refresh_token) : null;
  }

  close(): void {
    this.database.close();
  }
}
