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
import { deleteChat, getChat, getMessageCount, updateChatModel } from '@/db/queries';
import { createTransport } from '@/lib/ai';
import { loadMessagesFromDb } from '@/lib/chat-utils';
import { resolveModel } from '@/lib/model-resolution';
import type { ModelOption } from '@/lib/models';
import { getAllModels } from '@/lib/models';
import { hasAnyApiKey, hasApiKey } from '@/lib/secure-storage';

function ChatView({ chatId, initialModelId, onTitleChange }: ChatViewProps) {
  const db = useSQLiteContext();
  const [initialMessages, setInitialMessages] = useState<UIMessage[]>([]);
  const [transport, setTransport] = useState<DirectChatTransport | null>(null);
  const [ready, setReady] = useState(false);

  // Create transport and load messages
  useEffect(() => {
    const init = async () => {
      const [msgs, t] = await Promise.all([
        loadMessagesFromDb(db, chatId),
        createTransport(db, initialModelId),
      ]);
      setInitialMessages(msgs);
      setTransport(t);
      setReady(true);
    };
    void init();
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
      modelId={initialModelId}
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
  const colorScheme = useColorScheme();
  useEffect(() => {
    const loadChat = async () => {
      const chat = await getChat(db, Number(id));
      if (!chat) {
        return;
      }
      setChatTitle(chat.title);

      const allModels = await getAllModels(db);
      setModels(allModels);

      const resolved = await resolveModel(chat.model, allModels, db, Number(id));
      setModelId(resolved.modelId);

      const chatModel = allModels.find((m) => m.id === chat.model);
      const originalProviderHasApiKey = chatModel ? await hasApiKey(chatModel.providerId) : false;
      if (!originalProviderHasApiKey) {
        Alert.alert(
          'Provider Removed',
          'The provider initially used in this conversation has been removed. Switching models.',
        );
      }
    };
    void loadChat();
  }, [id, db]);

  const [hasKey, setHasKey] = useState(false);
  useEffect(() => {
    const checkApiKey = async () => {
      const anyKeyAvailable = await hasAnyApiKey();
      setHasKey(anyKeyAvailable);
    };
    void checkApiKey();
  }, []);

  useEffect(() => {
    return () => {
      const chatIdNum = Number(id);
      void getMessageCount(db, chatIdNum).then(async (count) => {
        if (count === 0) {
          await deleteChat(db, chatIdNum);
        }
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

  return (
    <>
      <Stack.Screen
        options={{
          title: '',
          headerBackTitle: 'Chats',
          headerStyle: {
            backgroundColor: colorScheme === 'dark' ? '#000000' : '#FFFFFF',
          },
          contentStyle: { backgroundColor: colorScheme === 'dark' ? '#000000' : '#FFFFFF' },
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
                void updateChatModel(db, Number(id), m.id);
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
        chatId={Number(id)}
        initialModelId={modelId}
        chatTitle={chatTitle}
        onTitleChange={(title) => setChatTitle(title)}
      />
    </>
  );
}
