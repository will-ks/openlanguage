import { Stack } from 'expo-router';
import { OnboardingProvider } from '@/components/onboarding/onboarding-context';

export default function OnboardingLayout() {
  return (
    <OnboardingProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="provider" />
        <Stack.Screen name="privacy" />
        <Stack.Screen name="api-key" />
        <Stack.Screen name="model" />
        <Stack.Screen name="languages" />
        <Stack.Screen name="voice" />
        <Stack.Screen name="done" />
      </Stack>
    </OnboardingProvider>
  );
}
