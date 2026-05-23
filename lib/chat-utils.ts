import type { SQLiteDatabase } from 'expo-sqlite';
import { getMessages } from '@/db/queries';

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
