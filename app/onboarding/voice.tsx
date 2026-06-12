import { Button, Host, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { buttonStyle, font, foregroundStyle, frame, padding } from '@expo/ui/swift-ui/modifiers';
import { useColorScheme } from 'react-native';
import { type RelativePathString, router } from 'expo-router';
import { useCallback } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOnboarding } from '@/components/onboarding/onboarding-context';
import { VoicePicker } from '@/components/shared/voice-picker';
import { background, primary, resolveColor } from '@/constants/colors';
import { setOnboardingStepCompleted } from '@/lib/secure-storage';

export default function VoiceStep() {
  const insets = useSafeAreaInsets();
  const colorSchemeResult = useColorScheme();
    const scheme = colorSchemeResult === 'dark' ? 'dark' : 'light';
  const { targetLanguage, ttsVoice, setTtsVoice } = useOnboarding();

  const handleContinue = useCallback(async () => {
    await setOnboardingStepCompleted('voice');
    router.push('/onboarding/done' as RelativePathString);
  }, []);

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
          <Image systemName="speaker.wave.2.fill" size={48} color={primary} />
          <VStack spacing={4} alignment="center">
            <Text modifiers={[font({ weight: 'semibold', size: 22 })]}>Choose a Voice</Text>
            <Text
              modifiers={[
                foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
                font({ size: 15 }),
              ]}
            >
              Select a voice for reading responses aloud
            </Text>
          </VStack>
          <VStack spacing={16} modifiers={[padding({ horizontal: 16, vertical: 12 })]}>
            <VoicePicker
              label={'Voice'}
              locale={targetLanguage}
              selection={ttsVoice}
              onSelectionChange={setTtsVoice}
            />
          </VStack>
          <Button
            label="Continue"
            onPress={() => void handleContinue()}
            modifiers={[buttonStyle('borderedProminent'), frame({ minWidth: 200 })]}
          />
        </VStack>

        <Spacer />
      </VStack>
    </Host>
  );
}
