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
import * as Speech from 'expo-speech';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert, Modal, useColorScheme, useWindowDimensions } from 'react-native';
import { MessageBubble } from '@/components/chat/message-bubble';
import type { ChatInnerProps } from '@/components/chat/types';
import { addMessage, updateChatTitle } from '@/db/queries';
import { useFileAttachments } from '@/hooks/use-file-attachments';
import { useSpeechToText } from '@/hooks/use-speech-to-text';
import { emitChatUpdated } from '@/lib/chat-events';
import { getTtsEnabled, getTtsVoice } from '@/lib/secure-storage';

function ChatInner({ transport, initialMessages, chatId, onTitleChange }: ChatInnerProps) {
  const db = useSQLiteContext();
  const colorScheme = useColorScheme();
  const systemFillBg = colorScheme === 'dark' ? '#2C2C2E' : '#F2F2F7';
  const [inputText, setInputText] = useState('');
  const { pendingFiles, pickImage, takePhoto, pickDocument, removeFile, clearFiles } =
    useFileAttachments();
  const [sending, setSending] = useState(false);
  const [textFieldKey, setTextFieldKey] = useState(0);
  const { fontScale } = useWindowDimensions();
  const [copySelectiveText, setCopySelectiveText] = useState<string | null>(null);

  const {
    recognizing,
    start: startSpeech,
    stop: stopSpeech,
  } = useSpeechToText({
    onResult: (transcript) => {
      setInputText(transcript);
      setTextFieldKey((k) => k + 1);
    },
  });

  const { messages, setMessages, sendMessage, status, stop } = useChat({
    transport,
    messages: initialMessages as unknown[] as Parameters<typeof useChat>[0] extends {
      messages?: infer M;
    }
      ? M
      : never,
    onFinish: async ({ message }) => {
      // Don't persist empty messages (e.g. from provider errors)
      if (!message.parts || message.parts.length === 0) {
        return;
      }

      // Persist the assistant's response
      const parts = JSON.stringify(message.parts);
      await addMessage(db, chatId, 'assistant', parts);
      emitChatUpdated();

      // Update chat title if it's the first message
      const firstUserMessage = initialMessages.find((msg) => msg.role === 'user');
      if (!firstUserMessage && message.parts[0]?.type === 'text') {
        const newTitle = message.parts[0].text.slice(0, 50);
        const finalTitle =
          newTitle.length < message.parts[0].text.length ? `${newTitle}...` : newTitle;
        await updateChatTitle(db, chatId, finalTitle);
        onTitleChange(finalTitle);
      }

      const ttsOn = await getTtsEnabled();
      if (ttsOn) {
        const textParts = message.parts
          .filter((p): p is { type: 'text'; text: string } => p.type === 'text')
          .map((p) => p.text)
          .join(' ');
        if (textParts) {
          const voice = (await getTtsVoice()) ?? undefined;
          Speech.speak(textParts, { voice });
        }
      }
    },
    onError: (err) => {
      console.error(err);
      setSending(false);
      setMessages((prev) => prev.filter((msg) => msg.parts.length > 0));
      Alert.alert('Error', err.message || 'An unexpected error occurred.');
    },
  });

  const isBusy = sending || status === 'submitted' || status === 'streaming';

  useEffect(() => {
    if (status === 'submitted' || status === 'streaming' || status === 'error') {
      setSending(false);
    }
  }, [status]);

  const handleSend = async () => {
    const text = inputText.trim();
    if (!(text || pendingFiles.length > 0) || isBusy) {
      return;
    }

    await Speech.stop();
    setSending(true);

    const parts = [];
    for (const file of pendingFiles) {
      parts.push(file);
    }
    if (text) {
      parts.push({ type: 'text' as const, text });
    }

    const userParts = JSON.stringify(parts);
    await addMessage(db, chatId, 'user', userParts);
    emitChatUpdated();

    if (recognizing) {
      stopSpeech();
    }
    if (pendingFiles.length > 0) {
      sendMessage({
        text: text || '',
        files: pendingFiles,
      });
      clearFiles();
    } else {
      sendMessage({ text });
    }
    setInputText('');
    setTextFieldKey((k) => k + 1);
  };

  return (
    <Host
      style={{ flex: 1, backgroundColor: colorScheme === 'dark' ? '#000000' : '#FFFFFF' }}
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
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                onCopySelective={(text) => setCopySelectiveText(text)}
              />
            ))}
            {isBusy && (
              <HStack spacing={8}>
                <ProgressView modifiers={[controlSize('small')]} />
                <Text modifiers={[foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}>
                  {isBusy && !sending ? 'Thinking...' : 'Uploading...'}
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
              onPress={startSpeech}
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
              onPress={() => {
                if (status === 'submitted' || status === 'streaming') {
                  stop();
                }
                setSending(false);
              }}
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
      <Modal
        visible={copySelectiveText !== null}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setCopySelectiveText(null)}
      >
        <Host style={{ flex: 1 }} useViewportSizeMeasurement>
          <VStack spacing={12} alignment="leading" modifiers={[padding({ all: 16 })]}>
            <HStack spacing={8} alignment="center">
              <Spacer />
              <Button
                label="Close"
                systemImage="xmark.circle.fill"
                onPress={() => setCopySelectiveText(null)}
                modifiers={[buttonStyle('borderless'), labelStyle('iconOnly')]}
              />
            </HStack>
            <ScrollView axes="vertical">
              <TextField
                key={copySelectiveText}
                defaultValue={copySelectiveText ?? ''}
                multiline
                autoFocus
                modifiers={[
                  textFieldStyle('roundedBorder'),
                  font({ size: Math.round(15 * fontScale) }),
                ]}
              />
            </ScrollView>
          </VStack>
        </Host>
      </Modal>
    </Host>
  );
}

export { ChatInner };
