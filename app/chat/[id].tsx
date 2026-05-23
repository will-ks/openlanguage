import type { UIMessage } from '@ai-sdk/react';
import { Host, ProgressView, Text, VStack } from '@expo/ui/swift-ui';
import { font, foregroundStyle, padding } from '@expo/ui/swift-ui/modifiers';
import type { DirectChatTransport } from 'ai';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { useColorScheme, useWindowDimensions } from 'react-native';
import { ChatInner } from '@/components/chat/chat-inner';
import type { ChatViewProps } from '@/components/chat/types';
import { background, resolveColor } from '@/constants/colors';
import { deleteChat, getChat, getMessageCount } from '@/db/queries';
import { createTransport } from '@/lib/ai';
import { loadMessagesFromDb } from '@/lib/chat-utils';
import { getDefaultModelId, getPromptSettings, hasAnyApiKey } from '@/lib/secure-storage';
import { getSystemPrompt, type Scenario } from '@/lib/system-prompt';
import { safeNumberParse } from '@/lib/validators';

function ChatView({ chatId, initialModelId, scenario, onTitleChange }: ChatViewProps) {
  const db = useSQLiteContext();
  const [initialMessages, setInitialMessages] = useState<UIMessage[]>([]);
  const [transport, setTransport] = useState<DirectChatTransport | null>(null);
  const [ready, setReady] = useState(false);

  // Create transport and load messages
  useEffect(() => {
    const controller = new AbortController();
    const init = async () => {
      const promptSettings = await getPromptSettings();
      const systemPrompt = getSystemPrompt({
        ...promptSettings,
        skillLevel: scenario.level,
        scenario,
      });
      const [msgs, t] = await Promise.all([
        loadMessagesFromDb(db, chatId),
        createTransport(db, initialModelId, systemPrompt),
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
  }, [chatId, initialModelId, scenario, db]);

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
  const [chatTitle, setChatTitle] = useState('');
  const [chatScenario, setChatScenario] = useState<Scenario | null>(null);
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

      const [chat, defaultModelId] = await Promise.all([
        getChat(db, chatIdNum),
        getDefaultModelId(),
      ]);
      if (controller.signal.aborted) {
        return;
      }
      if (chat) {
        setChatTitle(chat.title);
        if (chat.scenario) {
          setChatScenario(JSON.parse(chat.scenario) as Scenario);
        }
      }
      setModelId(defaultModelId);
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

  const chatIdNum = safeNumberParse(id);
  const renderBody = () => {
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
    if (chatIdNum !== null && chatScenario) {
      return (
        <ChatView
          key={`${id}-${modelId}`}
          chatId={chatIdNum}
          initialModelId={modelId}
          chatTitle={chatTitle}
          scenario={chatScenario}
          onTitleChange={(title) => setChatTitle(title)}
        />
      );
    }
    return null;
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: chatTitle,
          headerBackTitle: 'Chats',
          headerStyle: {
            backgroundColor: resolveColor(background, scheme),
          },
          contentStyle: { backgroundColor: resolveColor(background, scheme) },
        }}
      />
      {renderBody()}
    </>
  );
}
