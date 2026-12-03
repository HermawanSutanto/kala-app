import * as SQLite from 'expo-sqlite';

const DB_NAME = 'kala_local.db';
const CURRENT_SCHEMA_VERSION = 4;

let dbInstance: SQLite.SQLiteDatabase | null = null;

export function getDatabase(): SQLite.SQLiteDatabase {
  if (!dbInstance) {
    dbInstance = SQLite.openDatabaseSync(DB_NAME);
    migrateDatabase(dbInstance);
  }
  return dbInstance;
}

function migrateDatabase(db: SQLite.SQLiteDatabase): void {
  db.execSync('PRAGMA journal_mode = WAL;');
  db.execSync('PRAGMA foreign_keys = ON;');

  const row = db.getFirstSync<{ user_version: number }>('PRAGMA user_version;');
  const currentVersion = row?.user_version ?? 0;

  if (currentVersion < 1) {
    db.execSync(`
      CREATE TABLE IF NOT EXISTS app_preferences (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS spaces (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        member_cap INTEGER NOT NULL,
        is_shared INTEGER NOT NULL DEFAULT 0,
        members_json TEXT NOT NULL,
        theme_id TEXT NOT NULL,
        frame_style TEXT NOT NULL DEFAULT 'minimal',
        hd_quality INTEGER NOT NULL DEFAULT 0,
        streak_days INTEGER NOT NULL DEFAULT 0,
        daily_prompt TEXT,
        sync_status TEXT NOT NULL DEFAULT 'local_only',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS pap_photos (
        id TEXT PRIMARY KEY NOT NULL,
        space_id TEXT NOT NULL,
        date_key TEXT NOT NULL,
        sender_id TEXT NOT NULL,
        sender_name TEXT NOT NULL,
        captured_at TEXT NOT NULL,
        time_label TEXT NOT NULL,
        local_path TEXT NOT NULL,
        remote_url TEXT,
        caption TEXT NOT NULL DEFAULT '',
        location_json TEXT,
        special INTEGER NOT NULL DEFAULT 0,
        sticker TEXT,
        quality_mode TEXT NOT NULL,
        size_bytes INTEGER NOT NULL DEFAULT 0,
        size_label TEXT NOT NULL,
        reactions_json TEXT NOT NULL,
        my_reacts_json TEXT NOT NULL,
        sync_status TEXT NOT NULL DEFAULT 'local_only',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_pap_photos_space_date
        ON pap_photos (space_id, date_key);

      CREATE TABLE IF NOT EXISTS photo_comments (
        id TEXT PRIMARY KEY NOT NULL,
        photo_id TEXT NOT NULL,
        author_id TEXT NOT NULL,
        author_name TEXT NOT NULL,
        text TEXT NOT NULL,
        sync_status TEXT NOT NULL DEFAULT 'local_only',
        created_at TEXT NOT NULL,
        FOREIGN KEY (photo_id) REFERENCES pap_photos(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_photo_comments_photo
        ON photo_comments (photo_id);

      CREATE TABLE IF NOT EXISTS important_dates (
        id TEXT PRIMARY KEY NOT NULL,
        space_id TEXT NOT NULL,
        title TEXT NOT NULL,
        date_iso TEXT NOT NULL,
        category TEXT NOT NULL,
        reminder_enabled INTEGER NOT NULL DEFAULT 1,
        notification_id TEXT,
        auto_birthday INTEGER NOT NULL DEFAULT 0,
        sync_status TEXT NOT NULL DEFAULT 'local_only',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_important_dates_space
        ON important_dates (space_id, date_iso);
    `);
    db.execSync('PRAGMA user_version = 1;');
  }

  if (currentVersion < 2) {
    const columns = db.getAllSync<{ name: string }>('PRAGMA table_info(pap_photos);');
    const colNames = new Set(columns.map((c) => c.name));
    if (!colNames.has('focal_x')) {
      db.execSync('ALTER TABLE pap_photos ADD COLUMN focal_x REAL NOT NULL DEFAULT 0.5;');
    }
    if (!colNames.has('focal_y')) {
      db.execSync('ALTER TABLE pap_photos ADD COLUMN focal_y REAL NOT NULL DEFAULT 0.5;');
    }
    if (!colNames.has('face_count')) {
      db.execSync('ALTER TABLE pap_photos ADD COLUMN face_count INTEGER NOT NULL DEFAULT 0;');
    }
    if (!colNames.has('smile_score')) {
      db.execSync('ALTER TABLE pap_photos ADD COLUMN smile_score REAL NOT NULL DEFAULT 0;');
    }
    db.execSync('PRAGMA user_version = 2;');
  }

  if (currentVersion < 3) {
    const columns = db.getAllSync<{ name: string }>('PRAGMA table_info(pap_photos);');
    const colNames = new Set(columns.map((c) => c.name));
    if (!colNames.has('mood_tag')) {
      db.execSync('ALTER TABLE pap_photos ADD COLUMN mood_tag TEXT;');
    }
    db.execSync('PRAGMA user_version = 3;');
  }

  if (currentVersion < 4) {
    const spaceColumns = db.getAllSync<{ name: string }>('PRAGMA table_info(spaces);');
    const spaceColNames = new Set(spaceColumns.map((c) => c.name));
    if (!spaceColNames.has('owner_uid')) {
      db.execSync('ALTER TABLE spaces ADD COLUMN owner_uid TEXT;');
    }
    if (!spaceColNames.has('invite_code')) {
      db.execSync('ALTER TABLE spaces ADD COLUMN invite_code TEXT;');
    }
    if (!spaceColNames.has('member_uids_json')) {
      db.execSync('ALTER TABLE spaces ADD COLUMN member_uids_json TEXT;');
    }
    if (!spaceColNames.has('last_synced_at')) {
      db.execSync('ALTER TABLE spaces ADD COLUMN last_synced_at TEXT;');
    }

    const photoColumns = db.getAllSync<{ name: string }>('PRAGMA table_info(pap_photos);');
    const photoColNames = new Set(photoColumns.map((c) => c.name));
    if (!photoColNames.has('r2_key')) {
      db.execSync('ALTER TABLE pap_photos ADD COLUMN r2_key TEXT;');
    }
    if (!photoColNames.has('media_version')) {
      db.execSync('ALTER TABLE pap_photos ADD COLUMN media_version INTEGER NOT NULL DEFAULT 1;');
    }
    if (!photoColNames.has('local_media_version')) {
      db.execSync(
        'ALTER TABLE pap_photos ADD COLUMN local_media_version INTEGER NOT NULL DEFAULT 1;'
      );
    }
    if (!photoColNames.has('reactions_by_user_json')) {
      db.execSync('ALTER TABLE pap_photos ADD COLUMN reactions_by_user_json TEXT;');
    }

    db.execSync(`
      CREATE TABLE IF NOT EXISTS sync_queue (
        id TEXT PRIMARY KEY NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id TEXT NOT NULL,
        space_id TEXT NOT NULL,
        operation TEXT NOT NULL,
        payload_json TEXT,
        retry_count INTEGER NOT NULL DEFAULT 0,
        last_error TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_sync_queue_space
        ON sync_queue (space_id, entity_type, entity_id);
    `);

    db.execSync(`PRAGMA user_version = ${CURRENT_SCHEMA_VERSION};`);
  }
}
