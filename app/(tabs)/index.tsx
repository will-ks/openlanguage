import {
  Button,
  Host,
  HStack,
  Image,
  List,
  ListForEach,
  Section,
  Spacer,
  Text,
  VStack,
} from '@expo/ui/swift-ui';
import { buttonStyle, font, foregroundStyle, frame, listStyle } from '@expo/ui/swift-ui/modifiers';
import { useFocusEffect } from '@react-navigation/native';
import { type RelativePathString, router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { primary, secondary, warning } from '@/constants/colors';
import {
  type ChatWithLastMessage,
  createChat,
  deleteChat,
  getChatsWithLastMessage,
} from '@/db/queries';
import { onChatUpdated } from '@/lib/chat-events';
import { resolveModel } from '@/lib/model-resolution';
import type { ModelOption } from '@/lib/models';
import { getAllModels } from '@/lib/models';
import { getOnboardingCompleted, hasAnyApiKey } from '@/lib/secure-storage';
import { safeJsonParse } from '@/lib/validators';

interface MessagePart {
  type: string;
  text?: string;
}

function isMessageParts(v: unknown): v is MessagePart[] {
  return (
    Array.isArray(v) &&
    v.every((item) => typeof item === 'object' && item !== null && 'type' in item)
  );
}

function getMessagePreview(partsJson: string | undefined | null): string {
  if (!partsJson) {
    return 'New Chat';
  }
  const parts = safeJsonParse(partsJson, isMessageParts, []);
  const textPart = parts.find((p) => p.type === 'text');
  let text = textPart?.text?.replace(/\n/g, ' ').trim() || 'Attachment';

  if (text.length > 100) {
    text = `${text.substring(0, 97)}…`;
  }
  return text;
}

export default function ChatListScreen() {
  const db = useSQLiteContext();
  const [chats, setChats] = useState<ChatWithLastMessage[]>([]);
  const [models, setModels] = useState<ModelOption[]>([]);
  const [hasProviders, setHasProviders] = useState(true);
  const { fontScale } = useWindowDimensions();

  const loadChats = useCallback(async () => {
    const [result, allModels, anyKey, onboardingDone] = await Promise.all([
      getChatsWithLastMessage(db),
      getAllModels(db),
      hasAnyApiKey(),
      getOnboardingCompleted(),
    ]);
    setChats(result);
    setModels(allModels);
    setHasProviders(anyKey);

    if (!(onboardingDone || anyKey)) {
      router.replace('/onboarding' as RelativePathString);
      return;
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      void loadChats();
    }, [loadChats]),
  );

  useEffect(() => {
    const unsubscribe = onChatUpdated(() => {
      void loadChats();
    });
    return unsubscribe;
  }, [loadChats]);

  const handleNewChat = useCallback(async () => {
    const resolved = await resolveModel('', models);
    if (!resolved.providerHasApiKey) {
      return;
    }
    const id = await createChat(db, 'New Chat', resolved.modelId);
    router.push(`/chat/${id}` as RelativePathString);
  }, [db, models]);

  const handleDeleteChats = useCallback(
    async (indices: number[]) => {
      const idsToDelete = indices
        .map((i) => chats[i])
        .filter((c): c is (typeof chats)[number] => c !== undefined)
        .map((c) => c.id);
      await Promise.all(idsToDelete.map((id) => deleteChat(db, id)));
      await loadChats();
    },
    [db, chats, loadChats],
  );

  const formatTime = (timestamp: number): string => {
    const now = Math.floor(Date.now() / 1000);
    const diff = now - timestamp;
    if (diff < 60) {
      return 'Just now';
    }
    if (diff < 3600) {
      return `${Math.floor(diff / 60)}m ago`;
    }
    if (diff < 86400) {
      return `${Math.floor(diff / 3600)}h ago`;
    }
    if (diff < 604800) {
      return `${Math.floor(diff / 86400)}d ago`;
    }
    return new Date(timestamp * 1000).toLocaleDateString();
  };

  if (!hasProviders) {
    return (
      <Host style={{ flex: 1 }} useViewportSizeMeasurement>
        <List modifiers={[listStyle('insetGrouped')]}>
          <Section
            footer={
              <Text
                modifiers={[
                  foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
                  frame({ maxWidth: Number.MAX_SAFE_INTEGER, alignment: 'center' }),
                ]}
              >
                Add an API key to start chatting with AI models
              </Text>
            }
          >
            <VStack
              spacing={12}
              alignment="center"
              modifiers={[frame({ maxWidth: Number.MAX_SAFE_INTEGER, alignment: 'center' })]}
            >
              <Image systemName="exclamationmark.triangle" size={40} color={warning} />
              <Text modifiers={[font({ weight: 'semibold' })]}>No providers have been set up.</Text>
              <Button
                label="Set one up now"
                onPress={() => router.navigate('/settings')}
                modifiers={[buttonStyle('borderedProminent')]}
              />
            </VStack>
          </Section>
        </List>
      </Host>
    );
  }

  return (
    <Host style={{ flex: 1 }} useViewportSizeMeasurement>
      <List modifiers={[listStyle('insetGrouped')]}>
        <Section>
          <Button onPress={handleNewChat} modifiers={[]}>
            <HStack
              spacing={12}
              alignment="center"
              modifiers={[frame({ maxWidth: Number.MAX_SAFE_INTEGER, alignment: 'center' })]}
            >
              <Image systemName="plus.circle.fill" size={28} color={primary} />
              <Text
                modifiers={[
                  font({ weight: 'semibold' }),
                  foregroundStyle({ type: 'color', color: primary }),
                ]}
              >
                New Chat
              </Text>
            </HStack>
          </Button>
        </Section>

        <Section
          title="Conversations"
          footer={
            chats.length === 0 ? (
              <Text modifiers={[foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}>
                No conversations yet. Tap the button above to start one.
              </Text>
            ) : undefined
          }
        >
          <ListForEach onDelete={handleDeleteChats}>
            {chats.map((chat) => {
              const model = models.find((m) => m.id === chat.model);
              return (
                <Button
                  key={chat.id}
                  onPress={() => router.push(`/chat/${chat.id}` as RelativePathString)}
                  modifiers={[buttonStyle('plain')]}
                >
                  <HStack spacing={12} alignment="center">
                    <Image systemName="bubble.left" size={20} color={secondary} />
                    <VStack spacing={2} alignment="leading">
                      <Text
                        modifiers={[font({ weight: 'medium', size: Math.round(17 * fontScale) })]}
                      >
                        {getMessagePreview(chat.last_message_parts)}
                      </Text>
                      <HStack spacing={4}>
                        <Text
                          modifiers={[
                            font({ size: Math.round(13 * fontScale) }),
                            foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
                          ]}
                        >
                          {model?.name ?? chat.model}
                        </Text>
                        <Text
                          modifiers={[
                            font({ size: Math.round(13 * fontScale) }),
                            foregroundStyle({ type: 'hierarchical', style: 'tertiary' }),
                          ]}
                        >
                          · {formatTime(chat.updated_at)}
                        </Text>
                      </HStack>
                    </VStack>
                    <Spacer />
                  </HStack>
                </Button>
              );
            })}
          </ListForEach>
        </Section>
      </List>
    </Host>
  );
}
