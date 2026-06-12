import { Button, Host, Image, Picker, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  buttonStyle,
  font,
  foregroundStyle,
  frame,
  padding,
  tag,
} from '@expo/ui/swift-ui/modifiers';
import { router } from 'expo-router';
import { useCallback } from 'react';
import { useColorScheme } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOnboarding } from '@/components/onboarding/onboarding-context';
import { background, primary, resolveColor } from '@/constants/colors';
import type { ProviderId } from '@/lib/secure-storage';
import { setOnboardingStepCompleted } from '@/lib/secure-storage';

const PROVIDERS: { id: ProviderId; label: string }[] = [
  { id: 'openrouter', label: 'OpenRouter' },
  { id: 'openai', label: 'OpenAI' },
  { id: 'zhipu', label: 'Zhipu AI (Z.AI)' },
  { id: 'minimax', label: 'MiniMax' },
  { id: 'anthropic', label: 'Anthropic' },
  { id: 'mistral', label: 'Mistral' },
  { id: 'deepseek', label: 'DeepSeek' },
  { id: 'openai-compatible', label: 'OpenAI Compatible' },
  { id: 'groq', label: 'Groq' },
  { id: 'moonshotai', label: 'Moonshot AI' },
  { id: 'fireworks', label: 'Fireworks' },
  { id: 'togetherai', label: 'Together.ai' },
  { id: 'open-responses', label: 'Open Responses' },
];

export default function ProviderStep() {
  const insets = useSafeAreaInsets();
  const colorSchemeResult = useColorScheme();
  const scheme = colorSchemeResult === 'dark' ? 'dark' : 'light';
  const { provider, setProvider } = useOnboarding();

  const handleNext = useCallback(async () => {
    await setOnboardingStepCompleted('provider');
    router.push('/onboarding/privacy');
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
          <Image systemName="server.rack" size={48} color={primary} />
          <VStack spacing={4} alignment="center">
            <Text modifiers={[font({ weight: 'semibold', size: 22 })]}>Choose Your Provider</Text>
            <Text
              modifiers={[
                foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
                font({ size: 15 }),
              ]}
            >
              Select the AI service you'd like to use
            </Text>
          </VStack>
          <Picker selection={provider} onSelectionChange={(v) => setProvider(v)} label="Provider">
            {PROVIDERS.map((p) => (
              <Text key={p.id} modifiers={[tag(p.id)]}>
                {p.label}
              </Text>
            ))}
          </Picker>
          <Button
            label="Next"
            onPress={() => void handleNext()}
            modifiers={[buttonStyle('borderedProminent'), frame({ minWidth: 200 })]}
          />
        </VStack>

        <Spacer />
      </VStack>
    </Host>
  );
}
