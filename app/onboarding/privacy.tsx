import { Button, Host, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { buttonStyle, font, foregroundStyle, frame, padding } from '@expo/ui/swift-ui/modifiers';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback } from 'react';
import { useColorScheme } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOnboarding } from '@/components/onboarding/onboarding-context';
import { background, primary, resolveColor } from '@/constants/colors';
import { setOnboardingStepCompleted, setPrivacyConsented } from '@/lib/secure-storage';

const PRIVACY_POLICY_URL =
  'https://raw.githubusercontent.com/challenga-org/openlanguage/refs/heads/main/assets/app-store-privacy-policy.md';

const PROVIDER_LABELS: Record<string, string> = {
  openrouter: 'OpenRouter',
  openai: 'OpenAI',
  zhipu: 'Zhipu AI',
  minimax: 'MiniMax',
  anthropic: 'Anthropic',
  mistral: 'Mistral',
  deepseek: 'DeepSeek',
  'openai-compatible': 'your custom provider',
  groq: 'Groq',
  moonshotai: 'Moonshot AI',
  fireworks: 'Fireworks',
  togetherai: 'Together.ai',
  'open-responses': 'Open Responses',
};

export default function PrivacyStep() {
  const insets = useSafeAreaInsets();
  const colorSchemeResult = useColorScheme();
  const scheme = colorSchemeResult === 'dark' ? 'dark' : 'light';
  const { provider } = useOnboarding();

  const providerLabel = PROVIDER_LABELS[provider] ?? provider;

  const handleAgree = useCallback(async () => {
    await setPrivacyConsented();
    await setOnboardingStepCompleted('privacy');
    router.push('/onboarding/api-key');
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

        <VStack spacing={20} alignment="center">
          <Image systemName="lock.shield" size={48} color={primary} />
          <VStack spacing={4} alignment="center">
            <Text modifiers={[font({ weight: 'semibold', size: 22 })]}>Your Privacy</Text>
            <Text
              modifiers={[
                foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
                font({ size: 15 }),
              ]}
            >
              Here's what happens with your data
            </Text>
          </VStack>

          <VStack spacing={8} alignment="leading">
            <Text modifiers={[font({ weight: 'semibold', size: 17 })]}>
              Sent to {providerLabel}:
            </Text>
            <Text
              modifiers={[
                foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
                font({ size: 15 }),
              ]}
            >
              {'\u2022'} Chat messages and AI responses
            </Text>
            <Text
              modifiers={[
                foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
                font({ size: 15 }),
              ]}
            >
              {'\u2022'} Language and skill level preferences
            </Text>
            <Text
              modifiers={[
                foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
                font({ size: 15 }),
              ]}
            >
              {'\u2022'} Images and documents you attach
            </Text>
          </VStack>

          <VStack spacing={8} alignment="leading">
            <Text modifiers={[font({ weight: 'semibold', size: 17 })]}>Stays on your device:</Text>
            <Text
              modifiers={[
                foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
                font({ size: 15 }),
              ]}
            >
              {'\u2022'} API keys (iOS Keychain)
            </Text>
            <Text
              modifiers={[
                foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
                font({ size: 15 }),
              ]}
            >
              {'\u2022'} Conversation history (local storage)
            </Text>
            <Text
              modifiers={[
                foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
                font({ size: 15 }),
              ]}
            >
              {'\u2022'} Voice recognition (on-device only)
            </Text>
          </VStack>

          <Text
            modifiers={[
              foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
              font({ size: 13 }),
            ]}
          >
            OpenLanguage collects nothing. No analytics. No tracking.
          </Text>

          <Button
            label="Read Privacy Policy"
            onPress={() => void WebBrowser.openBrowserAsync(PRIVACY_POLICY_URL)}
            modifiers={[buttonStyle('bordered'), frame({ minWidth: 200 })]}
          />
          <Button
            label="Agree & Continue"
            onPress={() => void handleAgree()}
            modifiers={[buttonStyle('borderedProminent'), frame({ minWidth: 200 })]}
          />
        </VStack>

        <Spacer />
      </VStack>
    </Host>
  );
}
