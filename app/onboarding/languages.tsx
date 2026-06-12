import { Button, Host, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { buttonStyle, font, foregroundStyle, frame, padding } from '@expo/ui/swift-ui/modifiers';
import { useColorScheme } from 'react-native';
import { router } from 'expo-router';
import { useCallback } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOnboarding } from '@/components/onboarding/onboarding-context';
import { LanguagePicker } from '@/components/shared/language-picker';
import { background, primary, resolveColor } from '@/constants/colors';
import { setOnboardingStepCompleted } from '@/lib/secure-storage';

export default function LanguagesStep() {
  const insets = useSafeAreaInsets();
  const colorSchemeResult = useColorScheme();
    const scheme = colorSchemeResult === 'dark' ? 'dark' : 'light';
  const { nativeLanguage, setNativeLanguage, targetLanguage, setTargetLanguage } = useOnboarding();

  const handleContinue = useCallback(async () => {
    await setOnboardingStepCompleted('languages');
    router.push('/onboarding/voice');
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
          <Image systemName="globe" size={48} color={primary} />
          <VStack spacing={4} alignment="center">
            <Text modifiers={[font({ weight: 'semibold', size: 22 })]}>Your Languages</Text>
            <Text
              modifiers={[
                foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
                font({ size: 15 }),
              ]}
            >
              Choose your native and target language
            </Text>
          </VStack>
          <VStack spacing={8} alignment="center">
            <Text
              modifiers={[
                foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
                font({ size: 13, weight: 'medium' }),
              ]}
            >
              I speak
            </Text>
            <LanguagePicker
              selection={nativeLanguage.code}
              onSelectionChange={setNativeLanguage}
              label="Native Language"
            />
          </VStack>
          <VStack spacing={8} alignment="center">
            <Text
              modifiers={[
                foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
                font({ size: 13, weight: 'medium' }),
              ]}
            >
              I'm learning
            </Text>
            <LanguagePicker
              selection={targetLanguage.code}
              onSelectionChange={setTargetLanguage}
              label="Target Language"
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
