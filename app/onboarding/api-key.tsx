import {
  Button,
  Host,
  HStack,
  Image,
  ProgressView,
  SecureField,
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
  textFieldStyle,
} from '@expo/ui/swift-ui/modifiers';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOnboarding } from '@/components/onboarding/onboarding-context';
import { primary } from '@/constants/colors';
import { fetchAndCacheModels } from '@/lib/models';
import { saveApiKey, setSelectedProvider } from '@/lib/secure-storage';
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
  const {
    provider,
    apiKey,
    setApiKey,
    setModels,
    setDefaultModelId,
    isLoading,
    setIsLoading,
    error,
    setError,
  } = useOnboarding();

  const selectedProvider = validateProviderId(provider);

  const handleSave = useCallback(async () => {
    const trimmed = apiKey.trim();
    if (!trimmed) {
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      await saveApiKey(selectedProvider, trimmed);
      await setSelectedProvider(selectedProvider);
      const fetched = await fetchAndCacheModels(db, selectedProvider, trimmed);
      setModels(fetched);
      if (fetched.length > 0 && fetched[0]) {
        setDefaultModelId(fetched[0].id);
      }
      router.push('/onboarding/model');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to verify API key');
    } finally {
      setIsLoading(false);
    }
  }, [apiKey, selectedProvider, db, setIsLoading, setError, setModels, setDefaultModelId]);

  return (
    <Host style={{ flex: 1, paddingTop: insets.top, paddingBottom: insets.bottom }}>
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
              placeholder={PLACEHOLDERS[selectedProvider] ?? ''}
              onChangeText={setApiKey}
              onSubmit={() => void handleSave()}
              modifiers={[
                textFieldStyle('roundedBorder'),
                padding({ horizontal: 16, vertical: 12 }),
              ]}
            />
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
