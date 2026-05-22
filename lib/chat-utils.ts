import type { SQLiteDatabase } from 'expo-sqlite';
import { getMessages } from '@/db/queries';
import { resolveModel } from '@/lib/model-resolution';
import type { ModelOption } from '@/lib/models';

export async function loadMessagesFromDb(db: SQLiteDatabase, chatId: number) {
  const rows = await getMessages(db, chatId);
  return rows.map((row) => ({
    id: String(row.id),
    role: row.role,
    parts: JSON.parse(row.parts).map((part: { type: string; url?: string }) => {
      if (part.type === 'file') {
        return { ...part, url: '' };
      }
      return part;
    }),
  }));
}

export async function resolveModelId(
  db: SQLiteDatabase,
  chatId: number,
  chatModelId: string,
  allModels: ModelOption[],
): Promise<string> {
  const result = await resolveModel(chatModelId, allModels, db, chatId);
  return result.modelId;
}
