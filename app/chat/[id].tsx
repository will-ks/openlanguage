import type { UIMessage } from '@ai-sdk/react';
import { Host, ProgressView, Text, VStack } from '@expo/ui/swift-ui';
import { font, foregroundStyle, padding } from '@expo/ui/swift-ui/modifiers';
import type { DirectChatTransport } from 'ai';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert, useColorScheme, useWindowDimensions } from 'react-native';
import { ChatInner } from '@/components/chat/chat-inner';
import type { ChatViewProps } from '@/components/chat/types';
import { background, resolveColor } from '@/constants/colors';
import { deleteChat, getChat, getMessageCount, updateChatModel } from '@/db/queries';
import { createTransport } from '@/lib/ai';
import { loadMessagesFromDb } from '@/lib/chat-utils';
import { resolveModel } from '@/lib/model-resolution';
import type { ModelOption } from '@/lib/models';
import { getAllModels } from '@/lib/models';
import { hasAnyApiKey, hasApiKey } from '@/lib/secure-storage';
import { safeNumberParse } from '@/lib/validators';

async function checkProviderApiKey(chatModel: ModelOption | undefined) {
  const hasKey = chatModel ? await hasApiKey(chatModel.providerId) : false;
  if (!hasKey) {
    Alert.alert(
      'Provider Removed',
      'The provider initially used in this conversation has been removed. Switching models.',
    );
  }
}

function ChatView({ chatId, initialModelId, onTitleChange }: ChatViewProps) {
  const db = useSQLiteContext();
  const [initialMessages, setInitialMessages] = useState<UIMessage[]>([]);
  const [transport, setTransport] = useState<DirectChatTransport | null>(null);
  const [ready, setReady] = useState(false);

  // Create transport and load messages
  useEffect(() => {
    const controller = new AbortController();
    const init = async () => {
      const [msgs, t] = await Promise.all([
        loadMessagesFromDb(db, chatId),
        createTransport(db, initialModelId),
      ]);
      if (controller.signal.aborted) {
        return;
      }
      setInitialMessages(msgs);
      setTransport(t);
      setReady(true);
    };
    void init();
    return () => controller.abort();
  }, [chatId, initialModelId, db]);

  if (!(ready && transport)) {
    return (
      <Host style={{ flex: 1 }}>
        <VStack alignment="center" spacing={8}>
          <ProgressView />
        </VStack>
      </Host>
    );
  }

  return (
    <ChatInner
      transport={transport}
      initialMessages={initialMessages}
      chatId={chatId}
      onTitleChange={onTitleChange}
    />
  );
}

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const [modelId, setModelId] = useState<string | null>(null);
  const [chatTitle, setChatTitle] = useState('Chat');
  const [models, setModels] = useState<ModelOption[]>([]);
  const { fontScale } = useWindowDimensions();
  const colorSchemeResult = useColorScheme();
  const scheme = colorSchemeResult === 'dark' ? 'dark' : 'light';
  useEffect(() => {
    const controller = new AbortController();
    const loadChat = async () => {
      const chatIdNum = safeNumberParse(id);
      if (chatIdNum === null) {
        return;
      }

      const chat = await getChat(db, chatIdNum);
      if (!chat || controller.signal.aborted) {
        return;
      }
      setChatTitle(chat.title);

      const allModels = await getAllModels(db);
      if (controller.signal.aborted) {
        return;
      }
      setModels(allModels);

      const resolved = await resolveModel(chat.model, allModels, db, chatIdNum);
      if (controller.signal.aborted) {
        return;
      }
      setModelId(resolved.modelId);

      const chatModel = allModels.find((m) => m.id === chat.model);
      await checkProviderApiKey(chatModel);
    };
    void loadChat();
    return () => controller.abort();
  }, [id, db]);

  const [hasKey, setHasKey] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const checkApiKey = async () => {
      const anyKeyAvailable = await hasAnyApiKey();
      if (controller.signal.aborted) {
        return;
      }
      setHasKey(anyKeyAvailable);
    };
    void checkApiKey();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    return () => {
      const chatIdNum = safeNumberParse(id);
      if (chatIdNum === null) {
        return;
      }
      void getMessageCount(db, chatIdNum)
        .then(async (count) => {
          if (count === 0) {
            await deleteChat(db, chatIdNum);
          }
        })
        .catch((err) => {
          console.error('[cleanup deleteChat]:', err);
        });
    };
  }, [id, db]);

  if (!modelId) {
    return (
      <Host style={{ flex: 1 }}>
        <VStack alignment="center" spacing={8}>
          <ProgressView />
        </VStack>
      </Host>
    );
  }

  if (!hasKey) {
    return (
      <Host style={{ flex: 1 }}>
        <VStack alignment="center" spacing={8} modifiers={[padding({ all: 16 })]}>
          <Text
            modifiers={[
              font({ size: Math.round(18 * fontScale) }),
              foregroundStyle({ type: 'color', color: 'label' }),
            ]}
          >
            API Key Required
          </Text>
          <Text
            modifiers={[
              font({ size: Math.round(14 * fontScale) }),
              foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
            ]}
          >
            Please add an API key for any provider in Settings to get started.
          </Text>
        </VStack>
      </Host>
    );
  }

  const currentModelName = models.find((m) => m.id === modelId)?.name || 'Model';
  const chatIdNum = safeNumberParse(id);
  if (chatIdNum === null) {
    return null;
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: '',
          headerBackTitle: 'Chats',
          headerStyle: {
            backgroundColor: resolveColor(background, scheme),
          },
          contentStyle: { backgroundColor: resolveColor(background, scheme) },
        }}
      />
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Menu>
          <Stack.Toolbar.Label>{currentModelName}</Stack.Toolbar.Label>
          {models.map((m) => (
            <Stack.Toolbar.MenuAction
              key={m.id}
              icon={m.id === modelId ? 'checkmark' : undefined}
              onPress={() => {
                void updateChatModel(db, chatIdNum, m.id);
                setModelId(m.id);
              }}
            >
              {`${m.provider} – ${m.name}`}
            </Stack.Toolbar.MenuAction>
          ))}
        </Stack.Toolbar.Menu>
      </Stack.Toolbar>
      <ChatView
        key={`${id}-${modelId}`}
        chatId={chatIdNum}
        initialModelId={modelId}
        chatTitle={chatTitle}
        onTitleChange={(title) => setChatTitle(title)}
      />
    </>
  );
}
