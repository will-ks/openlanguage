import type { SQLiteDatabase } from 'expo-sqlite';
import type { ModelOption } from '@/lib/models';
import { hasApiKey, getDefaultModelId } from '@/lib/secure-storage';
import { getMessages, updateChatModel } from '@/db/queries';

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
  const chatModel = allModels.find((m) => m.id === chatModelId);
  if (chatModel && (await hasApiKey(chatModel.providerId))) {
    return chatModelId;
  }

  const savedDefault = await getDefaultModelId();
  const defaultModel = savedDefault ? allModels.find((m) => m.id === savedDefault) : null;
  if (defaultModel && (await hasApiKey(defaultModel.providerId))) {
    await updateChatModel(db, chatId, defaultModel.id);
    return defaultModel.id;
  }

  for (const m of allModels) {
    if (await hasApiKey(m.providerId)) {
      await updateChatModel(db, chatId, m.id);
      return m.id;
    }
  }

  return chatModelId;
}
