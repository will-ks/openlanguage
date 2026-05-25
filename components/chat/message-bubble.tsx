import type { UIMessage } from '@ai-sdk/react';
import { Button, ContextMenu, HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  background,
  buttonStyle,
  cornerRadius,
  font,
  foregroundStyle,
  frame,
  padding,
  resizable,
} from '@expo/ui/swift-ui/modifiers';
import * as Clipboard from 'expo-clipboard';
import { useColorScheme, useWindowDimensions } from 'react-native';
import { aiBubble, aiBubbleText, primary, resolveColor, userBubbleText } from '@/constants/colors';
import { speak } from '@/lib/speech';

export function MessageBubble({
  message,
  onCopySelective,
}: {
  message: UIMessage;
  onCopySelective: (text: string) => void;
}) {
  const isUser = message.role === 'user';
  const { fontScale } = useWindowDimensions();
  const rawScheme = useColorScheme();
  const hasVisibleContent = message.parts.some(
    (part) => part.type === 'file' || (part.type === 'text' && part.text.trim().length > 0),
  );

  if (!hasVisibleContent) {
    return null;
  }
  const scheme: 'light' | 'dark' = rawScheme === 'dark' ? 'dark' : 'light';
  const bubbleBg = isUser ? primary : resolveColor(aiBubble, scheme);
  const bubbleFg = isUser
    ? resolveColor(userBubbleText, scheme)
    : resolveColor(aiBubbleText, scheme);

  const getTextContent = (): string => {
    return message.parts
      .filter((part): part is Extract<typeof part, { type: 'text' }> => part.type === 'text')
      .map((part) => part.text)
      .join('\n');
  };

  const handleCopy = async () => {
    await Clipboard.setStringAsync(getTextContent());
  };

  return (
    <HStack spacing={0} alignment="center">
      {isUser && <Spacer />}
      <ContextMenu>
        <ContextMenu.Trigger>
          <VStack
            spacing={4}
            alignment="leading"
            modifiers={[padding({ all: 12 }), background(bubbleBg), cornerRadius(18), frame({})]}
          >
            {message.parts.map((part, i) => {
              if (part.type === 'text') {
                return (
                  <Text
                    // biome-ignore lint/suspicious/noArrayIndexKey: parts are ordered, index is stable within a message
                    key={`${message.id}-text-${i}`}
                    markdownEnabled
                    modifiers={[
                      foregroundStyle({ type: 'color', color: bubbleFg }),
                      font({ size: Math.round(16 * fontScale) }),
                    ]}
                  >
                    {part.text.replace(/^\n+/, '').replace(/\n+$/, '')}
                  </Text>
                );
              }
              if (part.type === 'file') {
                if (!part.url) {
                  return null;
                }
                return (
                  <Image
                    // biome-ignore lint/suspicious/noArrayIndexKey: parts are ordered, index is stable within a message
                    key={`${message.id}-file-${i}`}
                    uiImage={part.url}
                    modifiers={[resizable(), frame({ width: 60, height: 60 }), cornerRadius(8)]}
                  />
                );
              }
              return null;
            })}
          </VStack>
        </ContextMenu.Trigger>
        <ContextMenu.Items>
          <Button systemImage="doc.on.doc" onPress={handleCopy} modifiers={[buttonStyle('plain')]}>
            <Text>Copy</Text>
          </Button>
          <Button
            systemImage="text.cursor"
            onPress={() => onCopySelective(getTextContent())}
            modifiers={[buttonStyle('plain')]}
          >
            <Text>Copy Selective</Text>
          </Button>
          <Button
            systemImage="text.cursor"
            onPress={() => speak(getTextContent())}
            modifiers={[buttonStyle('plain')]}
          >
            <Text>Read Aloud</Text>
          </Button>
        </ContextMenu.Items>
      </ContextMenu>
      {!isUser && <Spacer />}
    </HStack>
  );
}
