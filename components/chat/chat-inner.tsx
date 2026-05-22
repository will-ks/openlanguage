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
import * as DocumentPicker from 'expo-document-picker';
import * as Speech from 'expo-speech';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import { Alert, Modal, useColorScheme, useWindowDimensions } from 'react-native';
import { MessageBubble } from '@/components/chat/message-bubble';
import type { ChatInnerProps, PendingFile } from '@/components/chat/types';
import { addMessage, updateChatTitle } from '@/db/queries';
import { useSpeechToText } from '@/hooks/use-speech-to-text';
import { emitChatUpdated } from '@/lib/chat-events';
import { getTtsEnabled, getTtsVoice } from '@/lib/secure-storage';

function ChatInner({ transport, initialMessages, chatId, onTitleChange }: ChatInnerProps) {
  const db = useSQLiteContext();
  const colorScheme = useColorScheme();
  const systemFillBg = colorScheme === 'dark' ? '#2C2C2E' : '#F2F2F7';
  const [inputText, setInputText] = useState('');
  const [pendingFiles, setPendingFiles] = useState<PendingFile[]>([]);
  const fileIdRef = useRef(0);
  const nextFileId = () => ++fileIdRef.current;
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
      setPendingFiles([]);
    } else {
      sendMessage({ text });
    }
    setInputText('');
    setTextFieldKey((k) => k + 1);
  };

  const handleImagePick = async () => {
    const { launchImageLibraryAsync, MediaTypeOptions, requestMediaLibraryPermissionsAsync } =
      await import('expo-image-picker');

    const { granted: libraryGranted } = await requestMediaLibraryPermissionsAsync();
    if (!libraryGranted) {
      return;
    }

    const result = await launchImageLibraryAsync({
      mediaTypes: MediaTypeOptions.Images,
      base64: true,
      quality: 0.8,
      multiple: true,
    });

    if (!result.canceled) {
      const newFiles = result.assets
        .filter((asset) => asset.base64 != null)
        .map((asset) => ({
          id: nextFileId(),
          type: 'file' as const,
          mediaType: 'image/jpeg',
          url: `data:image/jpeg;base64,${asset.base64}`,
          filename: 'photo.jpg',
        }));
      setPendingFiles((prev) => [...prev, ...newFiles]);
    }
  };

  const handleCameraCapture = async () => {
    const { launchCameraAsync, MediaTypeOptions, requestCameraPermissionsAsync } = await import(
      'expo-image-picker'
    );

    const { granted: cameraGranted } = await requestCameraPermissionsAsync();
    if (!cameraGranted) {
      return;
    }

    const result = await launchCameraAsync({
      mediaTypes: MediaTypeOptions.Images,
      base64: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0] && result.assets[0].base64) {
      const asset = result.assets[0];
      setPendingFiles((prev) => [
        ...prev,
        {
          id: nextFileId(),
          type: 'file' as const,
          mediaType: 'image/jpeg',
          url: `data:image/jpeg;base64,${asset.base64}`,
          filename: 'photo.jpg',
        },
      ]);
    }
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
                    onPress={() => setPendingFiles((prev) => prev.filter((f) => f.id !== file.id))}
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
            <Button
              systemImage="camera"
              onPress={handleCameraCapture}
              modifiers={[buttonStyle('plain')]}
            >
              <Text>Take picture</Text>
            </Button>
            <Button
              systemImage="photo"
              onPress={handleImagePick}
              modifiers={[buttonStyle('plain')]}
            >
              <Text>Photo</Text>
            </Button>
            <Button
              systemImage="doc"
              onPress={async () => {
                try {
                  const result = await DocumentPicker.getDocumentAsync({
                    type: '*/*',
                    base64: true,
                    multiple: true,
                  });
                  if (!result.canceled) {
                    const newFiles = result.assets.map((asset) => {
                      const mimeType = asset.mimeType || 'application/octet-stream';
                      return {
                        id: nextFileId(),
                        type: 'file' as const,
                        mediaType: mimeType,
                        url: `data:${mimeType};base64,${asset.base64}`,
                        filename: asset.name,
                      };
                    });
                    setPendingFiles((prev) => [...prev, ...newFiles]);
                  }
                } catch (err) {
                  console.error('Document picker error:', err);
                }
              }}
              modifiers={[buttonStyle('plain')]}
            >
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
