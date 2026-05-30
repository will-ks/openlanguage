import { createAnthropic } from '@ai-sdk/anthropic';
import { createDeepSeek } from '@ai-sdk/deepseek';
import { createFireworks } from '@ai-sdk/fireworks';
import { createGroq } from '@ai-sdk/groq';
import { createMistral } from '@ai-sdk/mistral';
import { createMoonshotAI } from '@ai-sdk/moonshotai';
import { createOpenAI } from '@ai-sdk/openai';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { createOpenResponses } from '@ai-sdk/open-responses';
import { createTogetherAI } from '@ai-sdk/togetherai';
import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { DirectChatTransport, ToolLoopAgent } from 'ai';
import { fetch as expoFetch } from 'expo/fetch';
import type { SQLiteDatabase } from 'expo-sqlite';
import { getModelById } from './models';
import type { ProviderId } from './secure-storage';
import { getApiKey, getBaseUrl } from './secure-storage';

type LanguageModelV1 = ReturnType<ReturnType<typeof createOpenAI>>;

const REQUEST_TIMEOUT_MS = 30_000;

// Expo fetch type is incompatible with AI SDK fetch signature — cast required
const expoFetchCast = expoFetch as unknown as typeof globalThis.fetch;

function createProviderModel(
  providerId: ProviderId,
  apiKey: string,
  modelId: string,
  baseUrl?: string,
): LanguageModelV1 {
  switch (providerId) {
    case 'openrouter': {
      const provider = createOpenRouter({
        apiKey,
        fetch: expoFetchCast,
        ...(baseUrl
          ? {
              // biome-ignore lint/style/useNamingConvention: AI SDK property name
              baseURL: baseUrl,
            }
          : {}),
      });
      return provider(modelId);
    }
    case 'openai': {
      const provider = createOpenAI({
        apiKey,
        fetch: expoFetchCast,
        ...(baseUrl
          ? {
              // biome-ignore lint/style/useNamingConvention: AI SDK property name
              baseURL: baseUrl,
            }
          : {}),
      });
      return provider(modelId);
    }
    case 'zhipu': {
      const provider = createOpenAICompatible({
        name: 'zhipu',
        // biome-ignore lint/style/useNamingConvention: AI SDK property name
        baseURL: baseUrl || 'https://open.bigmodel.cn/api/paas/v4',
        apiKey,
        fetch: expoFetchCast,
      });
      return provider(modelId);
    }
    case 'minimax': {
      const provider = createOpenAICompatible({
        name: 'minimax',
        // biome-ignore lint/style/useNamingConvention: AI SDK property name
        baseURL: baseUrl || 'https://api.minimax.io/v1',
        apiKey,
        fetch: expoFetchCast,
      });
      return provider(modelId);
    }
    case 'anthropic': {
      const provider = createAnthropic({
        apiKey,
        fetch: expoFetchCast,
        ...(baseUrl
          ? {
              // biome-ignore lint/style/useNamingConvention: AI SDK property name
              baseURL: baseUrl,
            }
          : {}),
      });
      return provider(modelId);
    }
    case 'mistral': {
      const provider = createMistral({
        apiKey,
        fetch: expoFetchCast,
        ...(baseUrl
          ? {
              // biome-ignore lint/style/useNamingConvention: AI SDK property name
              baseURL: baseUrl,
            }
          : {}),
      });
      return provider(modelId);
    }
    case 'deepseek': {
      const provider = createDeepSeek({
        apiKey,
        fetch: expoFetchCast,
        ...(baseUrl
          ? {
              // biome-ignore lint/style/useNamingConvention: AI SDK property name
              baseURL: baseUrl,
            }
          : {}),
      });
      return provider(modelId);
    }
    case 'openai-compatible': {
      const provider = createOpenAICompatible({
        name: 'openai-compatible',
        // biome-ignore lint/style/useNamingConvention: AI SDK property name
        baseURL: baseUrl ?? '',
        apiKey,
        fetch: expoFetchCast,
      });
      return provider(modelId);
    }
    case 'groq': {
      const provider = createGroq({
        apiKey,
        fetch: expoFetchCast,
        ...(baseUrl
          ? {
              // biome-ignore lint/style/useNamingConvention: AI SDK property name
              baseURL: baseUrl,
            }
          : {}),
      });
      return provider(modelId);
    }
    case 'moonshotai': {
      const provider = createMoonshotAI({
        apiKey,
        fetch: expoFetchCast,
        ...(baseUrl
          ? {
              // biome-ignore lint/style/useNamingConvention: AI SDK property name
              baseURL: baseUrl,
            }
          : {}),
      });
      return provider(modelId);
    }
    case 'fireworks': {
      const provider = createFireworks({
        apiKey,
        fetch: expoFetchCast,
        ...(baseUrl
          ? {
              // biome-ignore lint/style/useNamingConvention: AI SDK property name
              baseURL: baseUrl,
            }
          : {}),
      });
      return provider(modelId);
    }
    case 'togetherai': {
      const provider = createTogetherAI({
        apiKey,
        fetch: expoFetchCast,
        ...(baseUrl
          ? {
              // biome-ignore lint/style/useNamingConvention: AI SDK property name
              baseURL: baseUrl,
            }
          : {}),
      });
      return provider(modelId);
    }
    case 'open-responses': {
      const provider = createOpenResponses({
        name: 'open-responses',
        url: baseUrl ?? '',
        apiKey,
        fetch: expoFetchCast,
      });
      return provider(modelId);
    }
  }
}

export async function createAgent(
  db: SQLiteDatabase,
  modelId: string,
  instructions: string,
): Promise<ToolLoopAgent> {
  const modelOption = await getModelById(db, modelId);
  if (!modelOption) {
    throw new Error(`Unknown model: ${modelId}`);
  }

  const apiKey = await getApiKey(modelOption.providerId);
  if (!apiKey) {
    throw new Error(`API key not found for ${modelOption.providerId}. Please add it in Settings.`);
  }

  const baseUrl = (await getBaseUrl(modelOption.providerId)) || undefined;
  const model = createProviderModel(modelOption.providerId, apiKey, modelId, baseUrl);

  return new ToolLoopAgent({
    model,
    instructions,
  });
}

function wrapTransport(transport: DirectChatTransport): DirectChatTransport {
  const originalSendMessages = transport.sendMessages.bind(transport);
  const reconnectToStream = transport.reconnectToStream.bind(transport);

  return {
    sendMessages: async (options) => {
      const { messages, trigger, ...rest } = options;

      let latestUserMessageId: string | undefined;
      for (let i = messages.length - 1; i >= 0; i--) {
        const msg = messages[i];
        if (!msg) {
          console.warn('[wrapTransport]: message at index %d is undefined', i);
          const rawStream = await originalSendMessages(options);
          return createTimeoutStream(rawStream);
        }
        if (msg.role === 'user') {
          latestUserMessageId = msg.id;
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

      const stream = await originalSendMessages({ messages: filtered, trigger, ...rest });

      return createTimeoutStream(stream);
    },
    reconnectToStream,
  } as DirectChatTransport;
}

function createTimeoutStream<T>(stream: ReadableStream<T>): ReadableStream<T> {
  const reader = stream.getReader();
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  return new ReadableStream<T>({
    async pull(controller) {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        controller.error(
          new Error('Request timed out. Check your network connection and baseURL.'),
        );
      }, REQUEST_TIMEOUT_MS);

      try {
        const { done, value } = await reader.read();
        clearTimeout(timeoutId);

        if (done) {
          controller.close();
          return;
        }

        controller.enqueue(value);
      } catch (err) {
        clearTimeout(timeoutId);
        controller.error(err instanceof Error ? err : new Error(String(err)));
      }
    },
    cancel() {
      clearTimeout(timeoutId);
      return reader.cancel();
    },
  });
}

export async function createTransport(
  db: SQLiteDatabase,
  modelId: string,
  systemPrompt: string,
): Promise<DirectChatTransport> {
  const agent = await createAgent(db, modelId, systemPrompt);
  const transport = new DirectChatTransport({ agent });
  return wrapTransport(transport);
}
