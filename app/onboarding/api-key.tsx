import {
  Button,
  Host,
  HStack,
  Image,
  ProgressView,
  SecureField,
  Spacer,
  Text,
  TextField,
  VStack,
} from '@expo/ui/swift-ui';
import {
  buttonStyle,
  font,
  foregroundStyle,
  frame,
  padding,
  textFieldStyle,
} from '@expo/ui/swift-ui/modifiers';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';
import { useColorScheme } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOnboarding } from '@/components/onboarding/onboarding-context';
import { background, primary, resolveColor } from '@/constants/colors';
import { BASE_URL_HINT, fetchAndCacheModels, requiresBaseUrl } from '@/lib/models';
import {
  saveApiKey,
  saveBaseUrl,
  setOnboardingStepCompleted,
  setSelectedProvider,
} from '@/lib/secure-storage';
import { validateProviderId } from '@/lib/validators';

const PLACEHOLDERS: Record<string, string> = {
  openrouter: 'sk-or-...',
  openai: 'sk-...',
  zhipu: 'your-zhipu-api-key',
  minimax: 'your-minimax-api-key',
};

export default function ApiKeyStep() {
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const colorSchemeResult = useColorScheme();
  const scheme = colorSchemeResult === 'dark' ? 'dark' : 'light';
  const {
    provider,
    apiKey,
    setApiKey,
    baseUrl,
    setBaseUrl,
    setModels,
    setDefaultModelId,
    isLoading,
    setIsLoading,
    error,
    setError,
  } = useOnboarding();

  const selectedProvider = validateProviderId(provider);

  const missingBaseUrl = requiresBaseUrl(selectedProvider) && !baseUrl.trim();
  const handleSave = useCallback(async () => {
    const trimmed = apiKey.trim();
    if (!trimmed) {
      return;
    }

    const trimmedUrl = baseUrl.trim();
    if (missingBaseUrl) {
      setError(BASE_URL_HINT);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      await saveApiKey(selectedProvider, trimmed);
      await setSelectedProvider(selectedProvider);
      if (trimmedUrl) {
        await saveBaseUrl(selectedProvider, trimmedUrl);
      }
      const fetched = await fetchAndCacheModels(
        db,
        selectedProvider,
        trimmed,
        trimmedUrl || undefined,
      );
      setModels(fetched);
      if (fetched[0]) {
        setDefaultModelId(fetched[0].id);
      }
      await setOnboardingStepCompleted('api-key');
      router.push('/onboarding/model');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to verify API key');
    } finally {
      setIsLoading(false);
    }
  }, [
    apiKey,
    baseUrl,
    missingBaseUrl,
    selectedProvider,
    db,
    setIsLoading,
    setError,
    setModels,
    setDefaultModelId,
  ]);

  return (
    <Host
      style={{
        flex: 1,
        backgroundColor: resolveColor(background, scheme),
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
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

        <VStack spacing={24} alignment="center" modifiers={[padding({ horizontal: 20 })]}>
          <Image systemName="key.fill" size={48} color={primary} />
          <VStack spacing={4} alignment="center">
            <Text modifiers={[font({ weight: 'semibold', size: 22 })]}>Enter Your API Key</Text>
            <Text
              modifiers={[
                foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
                font({ size: 15 }),
              ]}
            >
              for {selectedProvider}
            </Text>
          </VStack>
          <VStack spacing={8} alignment="center">
            <SecureField
              placeholder={PLACEHOLDERS[selectedProvider] ?? 'your-api-key'}
              onChangeText={setApiKey}
              onSubmit={() => void handleSave()}
              modifiers={[
                textFieldStyle('roundedBorder'),
                padding({ horizontal: 16, vertical: 12 }),
              ]}
            />
            <TextField
              defaultValue={baseUrl}
              placeholder={
                requiresBaseUrl(selectedProvider)
                  ? 'Base URL (required)'
                  : 'Custom Base URL (optional)'
              }
              onChangeText={setBaseUrl}
              onSubmit={() => void handleSave()}
              modifiers={[
                textFieldStyle('roundedBorder'),
                padding({ horizontal: 16, vertical: 12 }),
              ]}
              keyboardType="url"
              autocorrection={false}
            />
            {requiresBaseUrl(selectedProvider) && error !== BASE_URL_HINT && (
              <Text modifiers={[foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}>
                {BASE_URL_HINT}
              </Text>
            )}
            {error && (
              <Text modifiers={[foregroundStyle({ type: 'color', color: '#FF3B30' })]}>
                {error}
              </Text>
            )}
          </VStack>
          <Text
            modifiers={[
              foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
              font({ size: 13 }),
            ]}
          >
            Your API key is stored securely in the iOS Keychain
          </Text>
          {isLoading ? (
            <HStack spacing={8} alignment="center">
              <ProgressView />
              <Text modifiers={[foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}>
                Verifying...
              </Text>
            </HStack>
          ) : (
            <Button
              label="Save & Continue"
              onPress={() => void handleSave()}
              modifiers={[buttonStyle('borderedProminent'), frame({ minWidth: 200 })]}
            />
          )}
        </VStack>

        <Spacer />
      </VStack>
    </Host>
  );
}
