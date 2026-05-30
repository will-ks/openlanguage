import { Button, Host, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { buttonStyle, font, foregroundStyle, frame, padding } from '@expo/ui/swift-ui/modifiers';
import { useColorScheme } from 'react-native';
import { router } from 'expo-router';
import { useCallback } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOnboarding } from '@/components/onboarding/onboarding-context';
import { background, resolveColor, success } from '@/constants/colors';
import {
  setDefaultModelId,
  setNativeLanguage,
  setOnboardingCompleted,
  setTargetLanguage,
  setTtsEnabled,
  setTtsVoice,
  setUsername,
} from '@/lib/secure-storage';

export default function DoneStep() {
  const insets = useSafeAreaInsets();
  const colorSchemeResult = useColorScheme();
    const scheme = colorSchemeResult === 'dark' ? 'dark' : 'light';
  const { defaultModelId, nativeLanguage, targetLanguage, ttsVoice, username } = useOnboarding();

  const handleComplete = useCallback(async () => {
    if (defaultModelId) {
      await setDefaultModelId(defaultModelId);
    }
    await setNativeLanguage(nativeLanguage);
    await setTargetLanguage(targetLanguage);
    if (ttsVoice) {
      await setTtsVoice(ttsVoice);
    }
    await setTtsEnabled(!!ttsVoice);
    if (username.trim()) {
      await setUsername(username.trim());
    }
    await setOnboardingCompleted();
    router.replace('/');
  }, [defaultModelId, nativeLanguage, targetLanguage, ttsVoice, username]);

  return (
    <Host
      style={{
        flex: 1,
        backgroundColor: resolveColor(background, scheme),
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
        paddingHorizontal: 20,
      }}
    >
      <VStack
        spacing={0}
        modifiers={[
          frame({ maxWidth: Number.MAX_SAFE_INTEGER, maxHeight: Number.MAX_SAFE_INTEGER }),
          padding({ horizontal: 16 }),
        ]}
      >
        <Spacer />

        <VStack spacing={24} alignment="center">
          <Image systemName="checkmark.circle.fill" size={64} color={success} />
          <VStack spacing={4} alignment="center">
            <Text modifiers={[font({ weight: 'bold', size: 28 })]}>You're All Set!</Text>
            <Text
              modifiers={[
                foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
                font({ size: 17 }),
              ]}
            >
              Your AI assistant is ready to go
            </Text>
          </VStack>
          <Button
            label="Start Chatting"
            onPress={() => void handleComplete()}
            modifiers={[buttonStyle('borderedProminent'), frame({ minWidth: 200 })]}
          />
        </VStack>

        <Spacer />
      </VStack>
    </Host>
  );
}
