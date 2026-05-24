import { Button, Host, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { buttonStyle, font, foregroundStyle, frame } from '@expo/ui/swift-ui/modifiers';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { primary } from '@/constants/colors';

export default function WelcomeStep() {
  const insets = useSafeAreaInsets();

  return (
    <Host
      style={{
        flex: 1,
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
        paddingHorizontal: 20,
      }}
    >
      <VStack
        spacing={0}
        modifiers={[
          frame({ maxWidth: Number.MAX_SAFE_INTEGER, maxHeight: Number.MAX_SAFE_INTEGER }),
        ]}
      >
        <Spacer />

        <VStack spacing={24} alignment="center">
          <Image systemName="sparkles" size={64} color={primary} />
          <VStack spacing={8} alignment="center">
            <Text modifiers={[font({ weight: 'bold', size: 28 })]}>Welcome to</Text>
            <Text modifiers={[font({ weight: 'bold', size: 28 })]}>Open Ios AI</Text>
          </VStack>
          <Text
            modifiers={[
              foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
              font({ size: 17 }),
            ]}
          >
            Chat with the best AI models from multiple providers, all from your iPhone.
          </Text>
          <Button
            label="Get Started"
            onPress={() => router.push('/onboarding/provider')}
            modifiers={[buttonStyle('borderedProminent'), frame({ minWidth: 200 })]}
          />
        </VStack>

        <Spacer />
      </VStack>
    </Host>
  );
}
