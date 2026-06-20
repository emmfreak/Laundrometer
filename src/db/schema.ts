/**
 * SQLite setup + migrations.
 *
 * Uses expo-sqlite's async API, which is identical on native and web
 * (web is backed by wa-sqlite/OPFS in a worker — persists in the browser
 * preview, no special headers required).
 */
import * as SQLite from "expo-sqlite";

export const DB_NAME = "laundrometer.db";

/** Default wears-before-wash if the user doesn't set one per item. */
export const DEFAULT_WEAR_THRESHOLD = 3;

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

/**
 * Open (once) and return the shared database handle, running migrations on
 * first open. Subsequent calls reuse the same promise.
 */
export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = openAndMigrate();
  }
  return dbPromise;
}

async function openAndMigrate(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DB_NAME);

  // WAL improves concurrency; PRAGMA user_version drives simple migrations.
  await db.execAsync("PRAGMA journal_mode = WAL;");

  const row = await db.getFirstAsync<{ user_version: number }>(
    "PRAGMA user_version;"
  );
  const version = row?.user_version ?? 0;

  if (version < 1) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS items (
        id              INTEGER PRIMARY KEY AUTOINCREMENT,
        name            TEXT    NOT NULL,
        category        TEXT    NOT NULL,
        primaryColor    TEXT    NOT NULL DEFAULT '',
        secondaryColor  TEXT,
        pattern         TEXT    NOT NULL DEFAULT '',
        notes           TEXT    NOT NULL DEFAULT '',
        photoUri        TEXT    NOT NULL,
        wearsSinceWash  INTEGER NOT NULL DEFAULT 0,
        wearThreshold   INTEGER NOT NULL DEFAULT ${DEFAULT_WEAR_THRESHOLD},
        lastWashedAt    TEXT,
        lastWornAt      TEXT,
        createdAt       TEXT    NOT NULL
      );
    `);
    await db.execAsync("PRAGMA user_version = 1;");
  }

  return db;
}
