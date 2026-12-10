PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS accounts (
    uuid TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    access_token TEXT NOT NULL,
    refresh_token TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    skin_url TEXT,
    is_active INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS auth_sessions (
    uuid TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    encrypted_refresh_token TEXT NOT NULL,
    microsoft_expires_at INTEGER NOT NULL,
    skin_url TEXT,
    is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS dev_test_profiles (
    uuid TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    placeholder_token TEXT NOT NULL, -- sentinel only; never used as an auth credential
    is_active INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS performance_profiles (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    is_preset INTEGER DEFAULT 0,
    min_ram_mb INTEGER NOT NULL DEFAULT 2048,
    max_ram_mb INTEGER NOT NULL DEFAULT 4096,
    java_path TEXT,
    gc_type TEXT NOT NULL DEFAULT 'G1GC', -- 'G1GC' | 'ZGC' | 'Shenandoah'
    jvm_args TEXT NOT NULL DEFAULT '',
    resolution_width INTEGER DEFAULT 1280,
    resolution_height INTEGER DEFAULT 720,
    fullscreen INTEGER DEFAULT 0,
    client_perf_flags TEXT DEFAULT '{}' -- JSON: entityCulling, fastMath, chunkUpdateLimit
);

CREATE TABLE IF NOT EXISTS instances (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    icon_path TEXT,
    mc_version TEXT NOT NULL,
    modloader TEXT NOT NULL, -- 'vanilla' | 'fabric' | 'forge' | 'neoforge' | 'quilt'
    modloader_version TEXT,
    use_custom_client INTEGER DEFAULT 1,
    performance_profile_id TEXT REFERENCES performance_profiles(id) ON DELETE SET NULL,
    modpack_source TEXT, -- 'modrinth' | 'curseforge' | 'zip' | null
    modpack_project_id TEXT,
    modpack_version_id TEXT,
    game_dir TEXT NOT NULL,
    last_played INTEGER,
    playtime_seconds INTEGER DEFAULT 0,
    created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS server_profiles (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    icon_base64 TEXT,
    address TEXT NOT NULL,
    port INTEGER NOT NULL DEFAULT 25565,
    instance_id TEXT REFERENCES instances(id) ON DELETE CASCADE,
    performance_profile_id TEXT REFERENCES performance_profiles(id) ON DELETE SET NULL,
    required_mc_version TEXT,
    required_modpack_id TEXT,
    auto_connect INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS backups (
    id TEXT PRIMARY KEY,
    instance_id TEXT NOT NULL REFERENCES instances(id) ON DELETE CASCADE,
    file_path TEXT NOT NULL,
    file_size_bytes INTEGER NOT NULL,
    sha256_checksum TEXT NOT NULL,
    trigger_type TEXT NOT NULL, -- 'manual' | 'scheduled' | 'pre_update'
    included_scopes TEXT NOT NULL, -- JSON array: ["saves", "config", "mods", "resourcepacks"]
    created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);