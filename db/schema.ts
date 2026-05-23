import type { SQLiteDatabase } from 'expo-sqlite';

export async function migrateDb(db: SQLiteDatabase): Promise<void> {
  const versionResult = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = versionResult?.user_version || 0;

  if (currentVersion < 1) {
    await db.execAsync(`
      PRAGMA journal_mode = 'wal';
      PRAGMA foreign_keys = ON;

      CREATE TABLE chats (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        model TEXT NOT NULL DEFAULT 'openai/gpt-4o-mini',
        created_at INTEGER NOT NULL DEFAULT (unixepoch()),
        updated_at INTEGER NOT NULL DEFAULT (unixepoch())
      );

      CREATE TABLE messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        chat_id INTEGER NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('user', 'assistant', 'system')),
        parts TEXT NOT NULL,  -- JSON array of UIMessage parts
        created_at INTEGER NOT NULL DEFAULT (unixepoch()),
        FOREIGN KEY (chat_id) REFERENCES chats (id) ON DELETE CASCADE
      );

      CREATE INDEX idx_messages_chat_id ON messages(chat_id);
      CREATE INDEX idx_chats_updated_at ON chats(updated_at DESC);
    `);
  }

  if (currentVersion < 2) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS cached_models (
        id TEXT NOT NULL,
        name TEXT NOT NULL,
        provider TEXT NOT NULL,
        provider_id TEXT NOT NULL,
        fetched_at INTEGER NOT NULL DEFAULT (unixepoch()),
        PRIMARY KEY (id, provider_id)
      );

      CREATE INDEX IF NOT EXISTS idx_cached_models_provider_id ON cached_models(provider_id);
    `);
  }

  if (currentVersion < 3) {
    const columns = await db.getAllAsync<{ name: string }>('PRAGMA table_info(chats)');
    const hasScenario = columns.some((col) => col.name === 'scenario');
    if (!hasScenario) {
      await db.execAsync('ALTER TABLE chats ADD COLUMN scenario TEXT');
    }
  }

  await db.execAsync('PRAGMA user_version = 3');
}
