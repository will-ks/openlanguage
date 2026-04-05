import { createOpenAI } from '@ai-sdk/openai';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { DirectChatTransport, ToolLoopAgent } from 'ai';
import { fetch as expoFetch } from 'expo/fetch';
import type { SQLiteDatabase } from 'expo-sqlite';
import { getModelById } from './models';
import type { ProviderId } from './secure-storage';
import { getApiKey } from './secure-storage';

type LanguageModelV1 = ReturnType<ReturnType<typeof createOpenAI>>;

const expoFetchCast = expoFetch as unknown as typeof globalThis.fetch;

function createProviderModel(
  providerId: ProviderId,
  apiKey: string,
  modelId: string,
): LanguageModelV1 {
  switch (providerId) {
    case 'openrouter': {
      const provider = createOpenRouter({ apiKey, fetch: expoFetchCast });
      return provider(modelId);
    }
    case 'openai': {
      const provider = createOpenAI({ apiKey, fetch: expoFetchCast });
      return provider(modelId);
    }
    case 'zhipu': {
      const provider = createOpenAICompatible({
        name: 'zhipu',
        // biome-ignore lint/style/useNamingConvention: AI SDK property name
        baseURL: 'https://open.bigmodel.cn/api/paas/v4',
        apiKey,
        fetch: expoFetchCast,
      });
      return provider(modelId);
    }
    case 'minimax': {
      const provider = createOpenAICompatible({
        name: 'minimax',
        // biome-ignore lint/style/useNamingConvention: AI SDK property name
        baseURL: 'https://api.minimax.io/v1',
        apiKey,
        fetch: expoFetchCast,
      });
      return provider(modelId);
    }
  }
}

export async function createAgent(db: SQLiteDatabase, modelId: string): Promise<ToolLoopAgent> {
  const modelOption = await getModelById(db, modelId);
  if (!modelOption) {
    throw new Error(`Unknown model: ${modelId}`);
  }

  const apiKey = await getApiKey(modelOption.providerId);
  if (!apiKey) {
    throw new Error(`API key not found for ${modelOption.providerId}. Please add it in Settings.`);
  }

  const model = createProviderModel(modelOption.providerId, apiKey, modelId);

  return new ToolLoopAgent({
    model,
    instructions: 'You are a helpful, concise assistant.',
  });
}

function stripFilesFromHistory(transport: DirectChatTransport): DirectChatTransport {
  const original = transport.sendMessages.bind(transport);

  transport.sendMessages = (options) => {
    const { messages, trigger, ...rest } = options;

    let latestUserMessageId: string | undefined;
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        latestUserMessageId = messages[i].id;
        break;
      }
    }

    const filtered = messages.map((msg) => {
      if (msg.role === 'user' && msg.id !== latestUserMessageId) {
        return {
          ...msg,
          parts: msg.parts.filter((part) => part.type !== 'file'),
        };
      }
      return msg;
    });

    return original({ messages: filtered, trigger, ...rest });
  };

  return transport;
}

export async function createTransport(
  db: SQLiteDatabase,
  modelId: string,
): Promise<DirectChatTransport> {
  const agent = await createAgent(db, modelId);
  const transport = new DirectChatTransport({ agent });
  return stripFilesFromHistory(transport);
}
