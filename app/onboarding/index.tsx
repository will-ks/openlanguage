import { Button, Host, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { buttonStyle, font, foregroundStyle, frame, padding } from '@expo/ui/swift-ui/modifiers';
import { useColorScheme } from 'react-native';
import { type RelativePathString, router } from 'expo-router';
import { useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { background, primary, resolveColor } from '@/constants/colors';
import { getFirstIncompleteOnboardingStep } from '@/lib/secure-storage';

const STEP_ROUTES: Record<string, string> = {
  provider: '/onboarding/provider',
  privacy: '/onboarding/privacy',
  'api-key': '/onboarding/api-key',
  model: '/onboarding/model',
  languages: '/onboarding/languages',
  voice: '/onboarding/voice',
};

export default function WelcomeStep() {
  const insets = useSafeAreaInsets();
  const colorSchemeResult = useColorScheme();
  const scheme = colorSchemeResult === 'dark' ? 'dark' : 'light';

  useEffect(() => {
    async function redirectToIncompleteStep() {
      const step = await getFirstIncompleteOnboardingStep();
      if (step && STEP_ROUTES[step]) {
        router.replace(STEP_ROUTES[step] as RelativePathString);
      }
    }
    void redirectToIncompleteStep();
  }, []);

  const handleGetStarted = () => {
    router.push('/onboarding/provider');
  };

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
          <Image systemName="globe" size={64} color={primary} />
          <VStack spacing={8} alignment="center">
            <Text modifiers={[font({ weight: 'bold', size: 28 })]}>Welcome to</Text>
            <Text modifiers={[font({ weight: 'bold', size: 28 })]}>OpenLanguage</Text>
          </VStack>
          <Text
            modifiers={[
              foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
              font({ size: 17 }),
            ]}
          >
            Your open source AI language tutor
          </Text>
          <Button
            label="Get Started"
            onPress={handleGetStarted}
            modifiers={[buttonStyle('borderedProminent'), frame({ minWidth: 200 })]}
          />
        </VStack>

        <Spacer />
      </VStack>
    </Host>
  );
}
