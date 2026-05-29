import { useChat } from '@ai-sdk/react';
import {
  Button,
  Host,
  HStack,
  Image,
  Menu,
  ProgressView,
  ScrollView,
  Spacer,
  Text,
  TextField,
  VStack,
} from '@expo/ui/swift-ui';
import {
  background,
  buttonStyle,
  controlSize,
  cornerRadius,
  defaultScrollAnchor,
  disabled,
  font,
  foregroundStyle,
  frame,
  labelStyle,
  padding,
  resizable,
  textFieldStyle,
} from '@expo/ui/swift-ui/modifiers';

import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Modal, useColorScheme, useWindowDimensions } from 'react-native';
import { MessageBubble } from '@/components/chat/message-bubble';
import type { ChatInnerProps } from '@/components/chat/types';
import { background as bgColor, resolveColor, secondaryBackground } from '@/constants/colors';
import { useChatPersistence } from '@/hooks/use-chat-persistence';
import { useFileAttachments } from '@/hooks/use-file-attachments';
import { useSpeechToText } from '@/hooks/use-speech-to-text';
import { useStreamingSentences } from '@/hooks/use-streaming-sentences';
import { useTextToSpeech } from '@/hooks/use-text-to-speech';
import { HIDDEN_SYSTEM_USER_MESSAGE_PREFIX } from '@/constants/messages';
import { BEGIN_CONVERSATION_MESSAGE } from '@/constants/prompts';
import { getNativeLanguage, getTargetLanguage } from '@/lib/secure-storage';
import type { Locale } from '@/constants/locales';
import { useGetCompletion } from '@/hooks/use-get-completion';
import { useInfoModal } from '@/components/context/info-modal';

function ChatInner({ transport, initialMessages, chatId, onTitleChange }: ChatInnerProps) {
  const db = useSQLiteContext();
  const rawScheme = useColorScheme();
  const scheme: 'light' | 'dark' = rawScheme === 'dark' ? 'dark' : 'light';
  const { saveAssistantMessage, saveUserMessage } = useChatPersistence({
    db,
    chatId,
    initialMessages,
    onTitleChange,
  });
  const systemFillBg = resolveColor(secondaryBackground, scheme);
  const [inputText, setInputText] = useState('');
  const { pendingFiles, pickImage, takePhoto, pickDocument, removeFile, clearFiles } =
    useFileAttachments();
  const [textFieldKey, setTextFieldKey] = useState(0);
  const { fontScale } = useWindowDimensions();
  const ignoreSpeechResultsRef = useRef(false);
  const conversationStartingMessageSentRef = useRef(false);
  const [nativeLanguage, setNativeLanguageState] = useState<Locale | undefined>();
  const [targetLanguage, setTargetLanguageState] = useState<Locale | undefined>();
  const { getCompletion, loading } = useGetCompletion();
  const { show: showModal } = useInfoModal();

  const { speak, stopSpeaking } = useTextToSpeech();
  const {
    feed,
    feedFinal,
    reset: resetSentences,
  } = useStreamingSentences({
    onSentence: useCallback(
      (sentence: string) => {
        speak([sentence]).catch(console.error);
      },
      [speak],
    ),
  });

  const handleSpeechResult = useCallback((transcript: string) => {
    if (ignoreSpeechResultsRef.current) {
      return;
    }
    setInputText(transcript);
    setTextFieldKey((k) => k + 1);
  }, []);

  const {
    recognizing,
    start: startSpeech,
    stop: stopSpeech,
  } = useSpeechToText({
    onResult: handleSpeechResult,
  });

  const { messages, setMessages, sendMessage, status, stop } = useChat({
    transport,
    messages: initialMessages as unknown[] as Parameters<typeof useChat>[0] extends {
      messages?: infer M;
    }
      ? M
      : never,
    onFinish: async ({ message }) => {
      await saveAssistantMessage(message);

      const textParts =
        message.parts
          ?.filter((p): p is { type: 'text'; text: string } => p.type === 'text')
          .map((p) => p.text) ?? [];
      feedFinal(textParts.join(' '));
    },
    onError: (err) => {
      setMessages((prev) => prev.filter((msg) => msg.parts.length > 0));
      Alert.alert('Error', err.message || 'An unexpected error occurred.');
    },
  });

  const isBusy = status === 'submitted' || status === 'streaming';

  useEffect(() => {
    if (status !== 'streaming') return;

    const lastMsg = messages[messages.length - 1];
    if (!lastMsg || lastMsg.role !== 'assistant') return;

    const text =
      lastMsg.parts
        ?.filter((p): p is { type: 'text'; text: string } => p.type === 'text')
        .map((p) => p.text)
        .join(' ') ?? '';
    feed(text);
  }, [messages, status, feed]);

  const handleStop = useCallback(() => {
    if (status === 'submitted' || status === 'streaming') {
      stop().catch(console.error);
      stopSpeaking();
      ignoreSpeechResultsRef.current = true;
    }
  }, [status, stop, stopSpeaking]);

  const handleTranslate = useCallback(
    (messageToTranslate: string) => {
      if (!(targetLanguage?.name && nativeLanguage?.name)) {
        return;
      }
      getCompletion(
        `Translate the following text from ${targetLanguage.name} to ${nativeLanguage.name}`,
        messageToTranslate,
        {
          onSuccess: (translation) => {
            showModal(
              'Translation',
              <ScrollView axes="vertical">
                <VStack spacing={12}>
                  <Text
                    key={`toTranslate-${messageToTranslate}`}
                    markdownEnabled
                    modifiers={[font({ weight: 'semibold' })]}
                  >
                    {messageToTranslate}
                  </Text>
                  <Spacer />

                  <Text markdownEnabled>{translation}</Text>
                </VStack>
              </ScrollView>,
            );
          },
          onError: (err) => {
            Alert.alert('Error', err.message || 'An unexpected error occurred.');
          },
        },
      ).catch(console.error);
    },
    [targetLanguage?.name, nativeLanguage?.name, getCompletion, showModal],
  );

  const handleStartSpeech = useCallback(() => {
    ignoreSpeechResultsRef.current = false;
    startSpeech().catch(console.error);
  }, [startSpeech]);

  const handleSend = useCallback(async () => {
    const text = inputText.trim();
    if (!(text || pendingFiles.length > 0) || isBusy) {
      return;
    }

    await stopSpeaking();
    resetSentences();
    ignoreSpeechResultsRef.current = true;

    const parts = [];
    for (const file of pendingFiles) {
      parts.push(file);
    }
    if (text) {
      parts.push({ type: 'text' as const, text });
    }

    await saveUserMessage(parts);

    if (recognizing) {
      stopSpeech();
    }
    if (pendingFiles.length > 0) {
      sendMessage({
        text: text || '',
        files: pendingFiles,
      }).catch(console.error);
      clearFiles();
    } else {
      sendMessage({ text }).catch(console.error);
    }
    setInputText('');
    setTextFieldKey((k) => k + 1);
  }, [
    inputText,
    pendingFiles,
    isBusy,
    stopSpeaking,
    resetSentences,
    saveUserMessage,
    recognizing,
    stopSpeech,
    sendMessage,
    clearFiles,
  ]);

  useEffect(() => {
    const loadLanguages = async () => {
      const [savedNative, savedTarget] = await Promise.all([
        getNativeLanguage(),
        getTargetLanguage(),
      ]);
      setNativeLanguageState(savedNative ?? undefined);
      setTargetLanguageState(savedTarget ?? undefined);
    };
    void loadLanguages();
  }, []);

  // Send conversation starting message
  useEffect(() => {
    if (initialMessages.length === 0 && !conversationStartingMessageSentRef.current) {
      void sendMessage({
        text: BEGIN_CONVERSATION_MESSAGE,
      });
      conversationStartingMessageSentRef.current = true;
    }
  }, [initialMessages.length, sendMessage]);

  return (
    <Host
      style={{ flex: 1, backgroundColor: resolveColor(bgColor, scheme) }}
      useViewportSizeMeasurement
    >
      <VStack spacing={0} alignment="leading">
        {/* Messages list */}
        <ScrollView axes="vertical" modifiers={[defaultScrollAnchor('bottom')]}>
          <VStack
            spacing={12}
            alignment="leading"
            modifiers={[padding({ horizontal: 16, vertical: 12 })]}
          >
            {messages
              .filter(
                (message) =>
                  !(
                    message.role === 'user' &&
                    message.parts[0]?.type === 'text' &&
                    message.parts[0].text.startsWith(HIDDEN_SYSTEM_USER_MESSAGE_PREFIX)
                  ),
              )
              .map((message) => (
                <MessageBubble key={message.id} message={message} onTranslate={handleTranslate} />
              ))}
            {isBusy && (
              <HStack spacing={8}>
                <ProgressView modifiers={[controlSize('small')]} />
                <Text modifiers={[foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}>
                  Thinking...
                </Text>
              </HStack>
            )}
          </VStack>
        </ScrollView>

        {/* Pending files preview */}
        {pendingFiles.length > 0 && (
          <ScrollView
            axes="horizontal"
            modifiers={[padding({ top: 8, leading: 16, trailing: 16 })]}
          >
            <HStack spacing={8} alignment="center">
              {pendingFiles.map((file) => (
                <HStack
                  key={`pending-${file.id}`}
                  spacing={6}
                  alignment="center"
                  modifiers={[padding({ all: 6 }), background(systemFillBg), cornerRadius(10)]}
                >
                  <Image
                    uiImage={file.url}
                    modifiers={[resizable(), frame({ width: 36, height: 36 }), cornerRadius(6)]}
                  />
                  <Text
                    modifiers={[
                      font({ size: Math.round(13 * fontScale) }),
                      foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
                    ]}
                  >
                    {file.filename}
                  </Text>
                  <Button
                    label="Remove"
                    systemImage="xmark.circle.fill"
                    onPress={() => removeFile(file.id)}
                    modifiers={[
                      buttonStyle('borderless'),
                      labelStyle('iconOnly'),
                      controlSize('mini'),
                      disabled(isBusy),
                    ]}
                  />
                </HStack>
              ))}
            </HStack>
          </ScrollView>
        )}

        {/* Input area */}
        <HStack
          spacing={8}
          alignment="center"
          modifiers={[padding({ horizontal: 16, vertical: 8 })]}
        >
          <Menu
            label="Attach"
            systemImage="plus.circle.fill"
            modifiers={[
              buttonStyle('borderless'),
              labelStyle('iconOnly'),
              controlSize('large'),
              font({ size: 28 }),
              foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
              disabled(isBusy),
            ]}
          >
            <Button systemImage="camera" onPress={takePhoto} modifiers={[buttonStyle('plain')]}>
              <Text>Take picture</Text>
            </Button>
            <Button systemImage="photo" onPress={pickImage} modifiers={[buttonStyle('plain')]}>
              <Text>Photo</Text>
            </Button>
            <Button systemImage="doc" onPress={pickDocument} modifiers={[buttonStyle('plain')]}>
              <Text>File</Text>
            </Button>
          </Menu>
          <TextField
            key={textFieldKey}
            placeholder="Message..."
            onChangeText={setInputText}
            onSubmit={handleSend}
            defaultValue={inputText}
            modifiers={[
              textFieldStyle('plain'),
              padding({ horizontal: 14, vertical: 10 }),
              background(systemFillBg),
              cornerRadius(20),
              disabled(isBusy),
            ]}
          />
          {recognizing ? (
            <Button
              label="Stop listening"
              systemImage="mic.fill"
              onPress={stopSpeech}
              modifiers={[
                buttonStyle('borderless'),
                labelStyle('iconOnly'),
                controlSize('large'),
                font({ size: 28 }),
                foregroundStyle({ type: 'color', color: 'red' }),
              ]}
            />
          ) : (
            <Button
              label="Speech"
              systemImage="mic"
              onPress={handleStartSpeech}
              modifiers={[
                buttonStyle('borderless'),
                labelStyle('iconOnly'),
                controlSize('large'),
                font({ size: 28 }),
                foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
                disabled(isBusy),
              ]}
            />
          )}
          {isBusy ? (
            <Button
              label="Stop"
              systemImage="stop.circle.fill"
              onPress={handleStop}
              modifiers={[
                buttonStyle('borderless'),
                labelStyle('iconOnly'),
                controlSize('large'),
                font({ size: 28 }),
              ]}
            />
          ) : (
            <Button
              label="Send"
              systemImage="arrow.up.circle.fill"
              onPress={handleSend}
              modifiers={[
                buttonStyle('borderless'),
                labelStyle('iconOnly'),
                controlSize('large'),
                font({ size: 28 }),
                disabled(!(inputText.trim() || pendingFiles.length > 0)),
              ]}
            />
          )}
        </HStack>
      </VStack>
      <Modal visible={loading} animationType="fade" transparent>
        <Host style={{ flex: 1 }} useViewportSizeMeasurement>
          <VStack
            alignment="center"
            modifiers={[
              frame({ maxWidth: Number.MAX_SAFE_INTEGER, maxHeight: Number.MAX_SAFE_INTEGER }),
              background({ rgba: 'rgba(0,0,0,0.4)' }),
            ]}
          >
            <VStack
              alignment="center"
              spacing={16}
              modifiers={[
                frame({ width: 140, height: 140 }),
                background(resolveColor(secondaryBackground, scheme)),
                cornerRadius(20),
              ]}
            >
              <ProgressView />
            </VStack>
          </VStack>
        </Host>
      </Modal>
    </Host>
  );
}

export { ChatInner };
