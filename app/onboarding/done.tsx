import { Button, Host, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { buttonStyle, font, foregroundStyle, frame } from '@expo/ui/swift-ui/modifiers';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCallback } from 'react';
import { success } from '@/constants/colors';
import { useOnboarding } from '@/components/onboarding/onboarding-context';
import { setDefaultModelId, setOnboardingCompleted } from '@/lib/secure-storage';

export default function DoneStep() {
  const insets = useSafeAreaInsets();
  const { defaultModelId } = useOnboarding();

  const handleComplete = useCallback(async () => {
    if (defaultModelId) {
      await setDefaultModelId(defaultModelId);
    }
    await setOnboardingCompleted();
    router.replace('/');
  }, [defaultModelId]);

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
