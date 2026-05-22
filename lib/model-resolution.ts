import type { SQLiteDatabase } from 'expo-sqlite';
import { updateChatModel } from '@/db/queries';
import type { ModelOption } from '@/lib/models';
import { getDefaultModelId, hasApiKey } from '@/lib/secure-storage';

export interface ResolvedModel {
  modelId: string;
  providerHasApiKey: boolean;
}

/**
 * Resolves the best available model ID from a list of candidates.
 *
 * Resolution order:
 * 1. Stored model (chatModelId) — if it has an API key, use it as-is
 * 2. Provider default (getDefaultModelId) — if it has an API key
 * 3. First model in allModels that has an API key
 * 4. Fallback: return the original chatModelId
 *
 * When db and chatId are provided, the chat's model is updated to reflect
 * the resolved choice. When omitted, no DB writes occur.
 */
export async function resolveModel(
  chatModelId: string,
  allModels: ModelOption[],
  db?: SQLiteDatabase,
  chatId?: number,
): Promise<ResolvedModel> {
  // 1. Check if the stored model still has a valid API key
  const chatModel = allModels.find((m) => m.id === chatModelId);
  if (chatModel && (await hasApiKey(chatModel.providerId))) {
    return { modelId: chatModelId, providerHasApiKey: true };
  }

  // 2. Check the saved default model
  const savedDefault = await getDefaultModelId();
  const defaultModel = savedDefault ? allModels.find((m) => m.id === savedDefault) : undefined;
  if (defaultModel && (await hasApiKey(defaultModel.providerId))) {
    if (db && chatId !== undefined) {
      await updateChatModel(db, chatId, defaultModel.id);
    }
    return { modelId: defaultModel.id, providerHasApiKey: true };
  }

  // 3. Find first model with an API key
  for (const m of allModels) {
    if (await hasApiKey(m.providerId)) {
      if (db && chatId !== undefined) {
        await updateChatModel(db, chatId, m.id);
      }
      return { modelId: m.id, providerHasApiKey: true };
    }
  }

  // 4. Fallback: no provider has an API key
  return { modelId: chatModelId, providerHasApiKey: false };
}
