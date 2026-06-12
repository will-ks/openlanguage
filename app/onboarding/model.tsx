import {
  Button,
  Host,
  HStack,
  Image,
  Picker,
  ProgressView,
  Spacer,
  Text,
  VStack,
} from '@expo/ui/swift-ui';
import {
  buttonStyle,
  font,
  foregroundStyle,
  frame,
  padding,
  tag,
  multilineTextAlignment,
} from '@expo/ui/swift-ui/modifiers';
import { useColorScheme } from 'react-native';
import { router } from 'expo-router';
import { useCallback } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOnboarding } from '@/components/onboarding/onboarding-context';
import { background, primary, resolveColor } from '@/constants/colors';
import { setOnboardingStepCompleted } from '@/lib/secure-storage';

export default function ModelStep() {
  const insets = useSafeAreaInsets();
  const colorSchemeResult = useColorScheme();
    const scheme = colorSchemeResult === 'dark' ? 'dark' : 'light';
  const { models, defaultModelId, setDefaultModelId, isLoading } = useOnboarding();

  const handleContinue = useCallback(async () => {
    await setOnboardingStepCompleted('model');
    router.push('/onboarding/languages');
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
          <Image systemName="brain.head.profile" size={48} color={primary} />
          <VStack spacing={12} alignment="center">
            <Text modifiers={[font({ weight: 'semibold', size: 22 })]}>Choose Model</Text>
            <Text
              modifiers={[
                foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
                font({ size: 15 }),
                multilineTextAlignment('center'),
              ]}
            >
              The quality of the model chosen will determine the quality of your conversations.
              Choose one that is fast and capable.
            </Text>
            <Text
              modifiers={[
                foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
                font({ size: 15 }),
                multilineTextAlignment('center'),
              ]}
            >
              e.g. Claude Sonnet, GPT-5 Mini, Gemini 3.5 Flash, or similar.
            </Text>
          </VStack>
          {models.length > 0 ? (
            <Picker
              selection={defaultModelId}
              onSelectionChange={(v) => setDefaultModelId(v)}
              label="Model"
            >
              {[...models].sort((a, b) => a.name.localeCompare(b.name)).map((m) => (
                <Text key={m.id} modifiers={[tag(m.id)]}>
                  {m.name}
                </Text>
              ))}
            </Picker>
          ) : isLoading ? (
            <HStack spacing={8} alignment="center">
              <ProgressView />
              <Text modifiers={[foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}>
                Fetching models...
              </Text>
            </HStack>
          ) : (
            <Text modifiers={[foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}>
              No models available. You can add them later in Settings.
            </Text>
          )}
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
