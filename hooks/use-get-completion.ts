import { useChat } from '@ai-sdk/react';
import type { DirectChatTransport } from 'ai';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createTransport } from '@/lib/ai';
import { resolveModel } from '@/lib/model-resolution';
import { getAllModels } from '@/lib/models';
import { getDefaultModelId } from '@/lib/secure-storage';

interface GetCompletionOptions {
  onError?: (error: Error) => void;
  onSuccess?: (text: string) => void;
}

function createTransportProxy() {
  let delegate: DirectChatTransport | null = null;

  const proxy = {
    sendMessages: (options: Parameters<DirectChatTransport['sendMessages']>[0]) => {
      if (!delegate) {
        throw new Error('Transport not initialized');
      }
      // Only send the latest user message — each completion is independent
      const { messages } = options;
      let lastUserIdx = -1;
      for (let i = messages.length - 1; i >= 0; i--) {
        if (messages[i]?.role === 'user') {
          lastUserIdx = i;
          break;
        }
      }
      const filtered = lastUserIdx >= 0 ? messages.slice(lastUserIdx) : messages;
      return delegate.sendMessages({ ...options, messages: filtered });
    },
    reconnectToStream: (options: Parameters<DirectChatTransport['reconnectToStream']>[0]) => {
      if (!delegate) {
        throw new Error('Transport not initialized');
      }
      return delegate.reconnectToStream(options);
    },
  };

  return {
    proxy: proxy as unknown as DirectChatTransport,
    setDelegate: (t: DirectChatTransport | null) => {
      delegate = t;
    },
  };
}

export function useGetCompletion() {
  const db = useSQLiteContext();
  const proxyRef = useRef(createTransportProxy());
  const resolveRef = useRef<((text: string) => void) | null>(null);
  const rejectRef = useRef<((error: Error) => void) | null>(null);
  const callbacksRef = useRef<GetCompletionOptions>({});
  const sendingRef = useRef(false);
  const [loading, setLoading] = useState(false);

  const { sendMessage } = useChat({
    transport: proxyRef.current.proxy,
    onFinish: ({ message }) => {
      const text =
        message.parts
          ?.filter((p): p is { type: 'text'; text: string } => p.type === 'text')
          .map((p) => p.text)
          .join('') ?? '';
      callbacksRef.current.onSuccess?.(text);
      resolveRef.current?.(text);
      resolveRef.current = null;
      rejectRef.current = null;
      sendingRef.current = false;
      setLoading(false);
    },
    onError: (err) => {
      callbacksRef.current.onError?.(err);
      rejectRef.current?.(err);
      resolveRef.current = null;
      rejectRef.current = null;
      sendingRef.current = false;
      setLoading(false);
    },
  });

  useEffect(() => {
    return () => {
      if (rejectRef.current) {
        rejectRef.current(new Error('Component unmounted during completion'));
      }
      sendingRef.current = false;
    };
  }, []);

  const getCompletion = useCallback(
    async (
      systemPrompt: string,
      userPrompt: string,
      options?: GetCompletionOptions,
    ): Promise<string> => {
      if (sendingRef.current) {
        throw new Error('A completion is already in progress');
      }

      callbacksRef.current = options ?? {};
      sendingRef.current = true;
      setLoading(true);

      try {
        const defaultModelId = await getDefaultModelId();
        const allModels = await getAllModels(db);
        const modelId = defaultModelId;
        if (!modelId) {
          throw new Error('No model available');
        }

        const resolved = await resolveModel(modelId, allModels);
        const transport = await createTransport(db, resolved.modelId, systemPrompt);
        proxyRef.current.setDelegate(transport);

        return await new Promise<string>((resolve, reject) => {
          resolveRef.current = resolve;
          rejectRef.current = reject;
          void sendMessage({ text: userPrompt });
        });
      } catch (err) {
        sendingRef.current = false;
        throw err;
      }
    },
    [db, sendMessage],
  );

  return { getCompletion, loading };
}
