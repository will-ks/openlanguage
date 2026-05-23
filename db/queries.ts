import type { SQLiteDatabase } from 'expo-sqlite';

export interface CachedModelRow {
  id: string;
  name: string;
  provider: string;
  provider_id: string;
  fetched_at: number;
}

export interface ChatRow {
  id: number;
  title: string;
  model: string;
  scenario: string | null;
  created_at: number;
  updated_at: number;
}

export interface MessageRow {
  id: number;
  chat_id: number;
  role: 'user' | 'assistant' | 'system';
  parts: string; // JSON string
  created_at: number;
}

export interface ChatWithLastMessage extends ChatRow {
  last_message_parts?: string;
  last_message_role?: string;
}

// Chat CRUD
export async function createChat(
  db: SQLiteDatabase,
  title: string,
  scenario: { title: string; description: string },
  model?: string,
): Promise<number> {
  try {
    const result = await db.runAsync(
      'INSERT INTO chats (title, model, scenario, created_at, updated_at) VALUES (?, ?, ?, unixepoch(), unixepoch())',
      title,
      model || '',
      JSON.stringify(scenario),
    );
    return result.lastInsertRowId;
  } catch (error) {
    console.error('[createChat]:', error);
    throw error;
  }
}

export async function getChats(db: SQLiteDatabase): Promise<ChatRow[]> {
  try {
    return await db.getAllAsync<ChatRow>('SELECT * FROM chats ORDER BY updated_at DESC');
  } catch (error) {
    console.error('[getChats]:', error);
    return [];
  }
}

export async function getChat(db: SQLiteDatabase, id: number): Promise<ChatRow | null> {
  try {
    const result = await db.getFirstAsync<ChatRow>('SELECT * FROM chats WHERE id = ?', id);
    return result || null;
  } catch (error) {
    console.error('[getChat]:', error);
    return null;
  }
}

export async function getChatsWithLastMessage(db: SQLiteDatabase): Promise<ChatWithLastMessage[]> {
  try {
    return await db.getAllAsync<ChatWithLastMessage>(
      `SELECT c.*,
      (SELECT m.parts FROM messages m WHERE m.chat_id = c.id ORDER BY m.created_at DESC LIMIT 1) as last_message_parts,
      (SELECT m.role FROM messages m WHERE m.chat_id = c.id ORDER BY m.created_at DESC LIMIT 1) as last_message_role
    FROM chats c
    WHERE EXISTS (SELECT 1 FROM messages m WHERE m.chat_id = c.id)
    ORDER BY c.updated_at DESC`,
    );
  } catch (error) {
    console.error('[getChatsWithLastMessage]:', error);
    return [];
  }
}

export async function deleteChat(db: SQLiteDatabase, id: number): Promise<void> {
  try {
    await db.runAsync('DELETE FROM chats WHERE id = ?', id);
  } catch (error) {
    console.error('[deleteChat]:', error);
    throw error;
  }
}

export async function updateChatTitle(
  db: SQLiteDatabase,
  id: number,
  title: string,
): Promise<void> {
  try {
    await db.runAsync(
      'UPDATE chats SET title = ?, updated_at = unixepoch() WHERE id = ?',
      title,
      id,
    );
  } catch (error) {
    console.error('[updateChatTitle]:', error);
    throw error;
  }
}

export async function updateChatModel(
  db: SQLiteDatabase,
  id: number,
  model: string,
): Promise<void> {
  try {
    await db.runAsync(
      'UPDATE chats SET model = ?, updated_at = unixepoch() WHERE id = ?',
      model,
      id,
    );
  } catch (error) {
    console.error('[updateChatModel]:', error);
    throw error;
  }
}

export async function touchChat(db: SQLiteDatabase, id: number): Promise<void> {
  try {
    await db.runAsync('UPDATE chats SET updated_at = unixepoch() WHERE id = ?', id);
  } catch (error) {
    console.error('[touchChat]:', error);
    throw error;
  }
}

// Message CRUD
export async function addMessage(
  db: SQLiteDatabase,
  chatId: number,
  role: MessageRow['role'],
  parts: string,
): Promise<number> {
  try {
    let lastInsertRowId = 0;
    await db.withExclusiveTransactionAsync(async (tx) => {
      const result = await tx.runAsync(
        'INSERT INTO messages (chat_id, role, parts, created_at) VALUES (?, ?, ?, unixepoch())',
        chatId,
        role,
        parts,
      );
      await tx.runAsync('UPDATE chats SET updated_at = unixepoch() WHERE id = ?', chatId);
      lastInsertRowId = result.lastInsertRowId;
    });
    return lastInsertRowId;
  } catch (error) {
    console.error('[addMessage]:', error);
    throw error;
  }
}

export async function getMessages(db: SQLiteDatabase, chatId: number): Promise<MessageRow[]> {
  try {
    return await db.getAllAsync<MessageRow>(
      'SELECT * FROM messages WHERE chat_id = ? ORDER BY created_at',
      chatId,
    );
  } catch (error) {
    console.error('[getMessages]:', error);
    return [];
  }
}

export async function getMessageCount(db: SQLiteDatabase, chatId: number): Promise<number> {
  try {
    const result = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM messages WHERE chat_id = ?',
      chatId,
    );
    return result?.count || 0;
  } catch (error) {
    console.error('[getMessageCount]:', error);
    throw error;
  }
}

export async function getCachedModels(db: SQLiteDatabase): Promise<CachedModelRow[]> {
  try {
    return await db.getAllAsync<CachedModelRow>(
      'SELECT * FROM cached_models ORDER BY provider_id, name',
    );
  } catch (error) {
    console.error('[getCachedModels]:', error);
    return [];
  }
}

export async function getCachedModelsByProvider(
  db: SQLiteDatabase,
  providerId: string,
): Promise<CachedModelRow[]> {
  try {
    return await db.getAllAsync<CachedModelRow>(
      'SELECT * FROM cached_models WHERE provider_id = ? ORDER BY name',
      providerId,
    );
  } catch (error) {
    console.error('[getCachedModelsByProvider]:', error);
    return [];
  }
}

export async function replaceCachedModels(
  db: SQLiteDatabase,
  providerId: string,
  models: Omit<CachedModelRow, 'fetched_at'>[],
): Promise<void> {
  try {
    await db.withExclusiveTransactionAsync(async (tx) => {
      await tx.runAsync('DELETE FROM cached_models WHERE provider_id = ?', providerId);
      for (const model of models) {
        await tx.runAsync(
          'INSERT INTO cached_models (id, name, provider, provider_id, fetched_at) VALUES (?, ?, ?, ?, unixepoch())',
          model.id,
          model.name,
          model.provider,
          model.provider_id,
        );
      }
    });
  } catch (error) {
    console.error('[replaceCachedModels]:', error);
    throw error;
  }
}

export async function getCachedModelById(
  db: SQLiteDatabase,
  id: string,
): Promise<CachedModelRow | null> {
  try {
    return await db.getFirstAsync<CachedModelRow>(
      'SELECT * FROM cached_models WHERE id = ? LIMIT 1',
      id,
    );
  } catch (error) {
    console.error('[getCachedModelById]:', error);
    return null;
  }
}

export async function deleteCachedModelsByProvider(
  db: SQLiteDatabase,
  providerId: string,
): Promise<void> {
  try {
    await db.runAsync('DELETE FROM cached_models WHERE provider_id = ?', providerId);
  } catch (error) {
    console.error('[deleteCachedModelsByProvider]:', error);
    throw error;
  }
}
