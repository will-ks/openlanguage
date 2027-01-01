import {
  Button,
  HStack,
  Image,
  LabeledContent,
  Picker,
  ProgressView,
  Section,
  SecureField,
  Spacer,
  Text,
  TextField,
} from '@expo/ui/swift-ui';
import { buttonStyle, foregroundStyle, tag } from '@expo/ui/swift-ui/modifiers';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { success } from '@/constants/colors';
import { deleteCachedModelsByProvider } from '@/db/queries';
import type { ModelOption } from '@/lib/models';
import { BASE_URL_HINT, fetchAndCacheModels, getAllModels, requiresBaseUrl } from '@/lib/models';
import {
  ALL_PROVIDER_IDS,
  deleteApiKey,
  getApiKey,
  getBaseUrl,
  hasApiKey,
  type ProviderId,
  saveApiKey,
  saveBaseUrl,
} from '@/lib/secure-storage';
import { validateProviderId } from '@/lib/validators';

const PROVIDERS: { id: ProviderId; label: string; placeholder: string }[] = [
  { id: 'openrouter', label: 'OpenRouter', placeholder: 'sk-or-...' },
  { id: 'openai', label: 'OpenAI', placeholder: 'sk-...' },
  { id: 'zhipu', label: 'Zhipu AI (Z.AI)', placeholder: 'your-zhipu-api-key' },
  { id: 'minimax', label: 'MiniMax', placeholder: 'your-minimax-api-key' },
  { id: 'anthropic', label: 'Anthropic', placeholder: 'sk-ant-...' },
  { id: 'mistral', label: 'Mistral', placeholder: 'your-mistral-api-key' },
  { id: 'deepseek', label: 'DeepSeek', placeholder: 'sk-...' },
  { id: 'openai-compatible', label: 'OpenAI Compatible', placeholder: 'your-api-key' },
  { id: 'groq', label: 'Groq', placeholder: 'gsk_...' },
  { id: 'moonshotai', label: 'Moonshot AI', placeholder: 'sk-...' },
  { id: 'fireworks', label: 'Fireworks', placeholder: 'your-fireworks-api-key' },
  { id: 'togetherai', label: 'Together.ai', placeholder: 'your-together-api-key' },
  { id: 'open-responses', label: 'Open Responses', placeholder: 'your-api-key' },
];

interface ProviderConfigSectionProps {
  onModelsUpdated: (models: ModelOption[]) => void;
}

export function ProviderConfigSection({ onModelsUpdated }: ProviderConfigSectionProps) {
  const db = useSQLiteContext();
  const [provider, setProvider] = useState<string>('openrouter');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [hasKey, setHasKey] = useState(false);
  const [maskedKey, setMaskedKey] = useState('');
  const [savedBaseUrl, setSavedBaseUrl] = useState('');
  const [baseUrlInput, setBaseUrlInput] = useState('');
  const [modelsLoading, setModelsLoading] = useState(false);
  const [configuredProviders, setConfiguredProviders] = useState<Set<string>>(new Set());

  const selectedProvider = validateProviderId(provider);

  const loadConfiguredProviders = useCallback(async () => {
    const results = await Promise.all(
      ALL_PROVIDER_IDS.map(async (pid) => ({ pid, has: await hasApiKey(pid) })),
    );
    setConfiguredProviders(new Set(results.filter((r) => r.has).map((r) => r.pid)));
  }, []);

  const loadKeyStatus = useCallback(async () => {
    const exists = await hasApiKey(selectedProvider);
    setHasKey(exists);
    if (exists) {
      const key = await getApiKey(selectedProvider);
      if (key) {
        setMaskedKey(`••••••••${key.slice(-4)}`);
      }
    } else {
      setMaskedKey('');
    }
    const url = (await getBaseUrl(selectedProvider)) ?? '';
    setSavedBaseUrl(url);
    setBaseUrlInput(url);
    await loadConfiguredProviders();
  }, [selectedProvider, loadConfiguredProviders]);

  useEffect(() => {
    void loadKeyStatus();
  }, [loadKeyStatus]);

  const refreshAllModels = useCallback(async () => {
    const allCached = await getAllModels(db);
    onModelsUpdated(allCached);
  }, [db, onModelsUpdated]);

  const handleFetchModels = useCallback(async () => {
    const apiKey = await getApiKey(selectedProvider);
    if (!apiKey) {
      Alert.alert(
        'No API Key',
        `Please add your ${PROVIDERS.find((p) => p.id === selectedProvider)?.label ?? ''} API key first.`,
      );
      return;
    }

    const baseUrl = (await getBaseUrl(selectedProvider)) || undefined;
    setModelsLoading(true);
    try {
      await fetchAndCacheModels(db, selectedProvider, apiKey, baseUrl);
      await refreshAllModels();
      Alert.alert('Models Updated', `Models updated successfully.`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      Alert.alert('Failed to Fetch Models', message);
    } finally {
      setModelsLoading(false);
    }
  }, [db, selectedProvider, refreshAllModels]);

  const handleProviderChange = useCallback(
    async (newProvider: string) => {
      setApiKeyInput('');
      setBaseUrlInput('');
      setSavedBaseUrl('');
      setProvider(newProvider);
      const pid = validateProviderId(newProvider);
      const apiKey = await getApiKey(pid);
      if (apiKey) {
        const baseUrl = (await getBaseUrl(pid)) || undefined;
        setModelsLoading(true);
        try {
          await fetchAndCacheModels(db, pid, apiKey, baseUrl);
          await refreshAllModels();
        } catch (e) {
          console.error('Failed to fetch models on provider switch:', e);
        } finally {
          setModelsLoading(false);
        }
      }
    },
    [db, refreshAllModels],
  );

  const handleSave = useCallback(async () => {
    const trimmed = apiKeyInput.trim();
    if (!trimmed) {
      return;
    }
    const baseUrl = (await getBaseUrl(selectedProvider))?.trim() || undefined;
    if (requiresBaseUrl(selectedProvider) && !baseUrl) {
      Alert.alert('Base URL required', BASE_URL_HINT);
      return;
    }
    await saveApiKey(selectedProvider, trimmed);
    setApiKeyInput('');
    await loadKeyStatus();
    setModelsLoading(true);
    try {
      await fetchAndCacheModels(db, selectedProvider, trimmed, baseUrl);
      await refreshAllModels();
    } catch (e) {
      console.error('Failed to fetch models after saving API key:', e);
    } finally {
      setModelsLoading(false);
    }

    Alert.alert('Saved', 'API key saved to iOS Keychain');
  }, [apiKeyInput, loadKeyStatus, selectedProvider, db, refreshAllModels]);

  const handleDelete = useCallback(async () => {
    await deleteApiKey(selectedProvider);
    await deleteCachedModelsByProvider(db, selectedProvider);
    await refreshAllModels();
    setMaskedKey('');
    setHasKey(false);
    Alert.alert('Removed', 'API key removed.');
  }, [selectedProvider, db, refreshAllModels]);

  const handleBaseUrlBlur = useCallback(async () => {
    const urlToSave = baseUrlInput.trim();
    if (urlToSave !== savedBaseUrl) {
      await saveBaseUrl(selectedProvider, urlToSave);
      setSavedBaseUrl(urlToSave);
    }
  }, [baseUrlInput, savedBaseUrl, selectedProvider]);

  const currentPlaceholder = PROVIDERS.find((p) => p.id === selectedProvider)?.placeholder ?? '';

  return (
    <>
      <Section title="Providers">
        <Picker
          selection={provider}
          onSelectionChange={(v) => void handleProviderChange(v)}
          label="AI Provider"
        >
          {PROVIDERS.map((p) => (
            <Text key={p.id} modifiers={[tag(p.id)]}>
              {configuredProviders.has(p.id) ? `● ${p.label}` : `○ ${p.label}`}
            </Text>
          ))}
        </Picker>
      </Section>

      <Section
        title={`${PROVIDERS.find((p) => p.id === selectedProvider)?.label ?? ''} Configuration`}
        footer={
          <Text modifiers={[foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}>
            {requiresBaseUrl(selectedProvider)
              ? BASE_URL_HINT
              : 'Your API key is stored securely in iOS Keychain'}
          </Text>
        }
      >
        {hasKey ? (
          <Button modifiers={[buttonStyle('plain')]}>
            <HStack spacing={8} alignment="center">
              <Image systemName="key.fill" size={16} color={success} />
              <Text>{maskedKey}</Text>
              <Spacer />
              <Button label="Remove" onPress={handleDelete} modifiers={[buttonStyle('plain')]} />
            </HStack>
          </Button>
        ) : (
          <LabeledContent label="API Key">
            <SecureField
              key={selectedProvider}
              placeholder={currentPlaceholder}
              onChangeText={setApiKeyInput}
              onSubmit={handleSave}
            />
          </LabeledContent>
        )}
        {!hasKey && (
          <Button
            label="Save API Key"
            onPress={handleSave}
            modifiers={[buttonStyle('borderedProminent')]}
          />
        )}
        <LabeledContent
          label={requiresBaseUrl(selectedProvider) ? 'Base URL (required)' : 'Base URL'}
        >
          <TextField
            key={`baseurl-${selectedProvider}-${savedBaseUrl}`}
            defaultValue={savedBaseUrl}
            placeholder={
              requiresBaseUrl(selectedProvider)
                ? 'https://api.example.com/v1'
                : 'https://api.example.com/v1 (optional)'
            }
            onChangeText={setBaseUrlInput}
            onChangeFocus={(focused) => {
              if (!focused) {
                void handleBaseUrlBlur();
              }
            }}
            keyboardType="url"
            autocorrection={false}
          />
        </LabeledContent>
        {hasKey &&
          (modelsLoading ? (
            <HStack spacing={8} alignment="center">
              <ProgressView modifiers={[buttonStyle('plain')]} />
              <Text modifiers={[foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}>
                Fetching models...
              </Text>
            </HStack>
          ) : (
            <Button
              label="Update Models"
              systemImage="arrow.clockwise"
              onPress={() => void handleFetchModels()}
              modifiers={[buttonStyle('bordered')]}
            />
          ))}
      </Section>
    </>
  );
}
