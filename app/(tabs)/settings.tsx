import {
  Button,
  Form,
  Host,
  HStack,
  Image,
  Picker,
  ProgressView,
  Section,
  SecureField,
  Spacer,
  Text,
  TextField,
  Toggle,
} from '@expo/ui/swift-ui';
import { buttonStyle, foregroundStyle, listStyle, tag } from '@expo/ui/swift-ui/modifiers';
import * as Speech from 'expo-speech';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { Alert, AppState } from 'react-native';
import { success } from '@/constants/colors';
import { deleteCachedModelsByProvider } from '@/db/queries';
import type { ModelOption } from '@/lib/models';
import { fetchAndCacheModels, getAllModels } from '@/lib/models';
import {
  ALL_PROVIDER_IDS,
  deleteApiKey,
  getApiKey,
  getBaseURL,
  getDefaultModelId,
  getTtsEnabled,
  getTtsVoice,
  hasApiKey,
  type ProviderId,
  saveApiKey,
  saveBaseURL,
  setDefaultModelId,
  setTtsEnabled,
  setTtsVoice,
} from '@/lib/secure-storage';
import { validateProviderId } from '@/lib/validators';

const PROVIDERS: { id: ProviderId; label: string; placeholder: string }[] = [
  { id: 'openrouter', label: 'OpenRouter', placeholder: 'sk-or-...' },
  { id: 'openai', label: 'OpenAI', placeholder: 'sk-...' },
  { id: 'zhipu', label: 'Zhipu AI (Z.AI)', placeholder: 'your-zhipu-api-key' },
  { id: 'minimax', label: 'MiniMax', placeholder: 'your-minimax-api-key' },
];

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const [provider, setProvider] = useState<string>('openrouter');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [hasKey, setHasKey] = useState(false);
  const [maskedKey, setMaskedKey] = useState('');
  const [savedBaseUrl, setSavedBaseUrl] = useState('');
  const [baseUrlInput, setBaseUrlInput] = useState('');
  const [modelsLoading, setModelsLoading] = useState(false);
  const [defaultModelId, setDefaultModelIdState] = useState<string>('');
  const [allModels, setAllModels] = useState<ModelOption[]>([]);
  const [configuredProviders, setConfiguredProviders] = useState<Set<string>>(new Set());
  const [ttsEnabled, setTtsEnabledState] = useState(false);
  const [ttsVoices, setTtsVoices] = useState<Speech.Voice[]>([]);
  const [ttsVoiceId, setTtsVoiceIdState] = useState<string>('');

  const selectedProvider = validateProviderId(provider);

  const loadConfiguredProviders = useCallback(async () => {
    const results = await Promise.all(
      ALL_PROVIDER_IDS.map(async (pid) => ({ pid, has: await hasApiKey(pid) })),
    );
    setConfiguredProviders(new Set(results.filter((r) => r.has).map((r) => r.pid)));
  }, []);

  const refreshAvailableVoices = useCallback(async () => {
    const voices = await Speech.getAvailableVoicesAsync();
    setTtsVoices(voices.filter((v) => v.language.startsWith('en-')));
  }, []);

  useEffect(() => {
    const loadDefaults = async () => {
      const [savedDefault, models, tts, savedVoiceId] = await Promise.all([
        getDefaultModelId(),
        getAllModels(db),
        getTtsEnabled(),
        getTtsVoice(),
      ]);
      setDefaultModelIdState(savedDefault ?? '');
      setAllModels(models);
      setTtsEnabledState(tts);
      setTtsVoiceIdState(savedVoiceId ?? '');
      await refreshAvailableVoices();
      await loadConfiguredProviders();
    };
    void loadDefaults();
  }, [db, loadConfiguredProviders, refreshAvailableVoices]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void refreshAvailableVoices();
      }
    });
    return () => sub.remove();
  }, [refreshAvailableVoices]);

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
    const url = (await getBaseURL(selectedProvider)) ?? '';
    setSavedBaseUrl(url);
    setBaseUrlInput('');
    await loadConfiguredProviders();
  }, [selectedProvider, loadConfiguredProviders]);

  useEffect(() => {
    void loadKeyStatus();
  }, [loadKeyStatus]);

  const handleFetchModels = useCallback(async () => {
    const apiKey = await getApiKey(selectedProvider);
    if (!apiKey) {
      Alert.alert(
        'No API Key',
        `Please add your ${PROVIDERS.find((p) => p.id === selectedProvider)?.label ?? ''} API key first.`,
      );
      return;
    }

    setModelsLoading(true);
    try {
      const models = await fetchAndCacheModels(db, selectedProvider, apiKey);
      const allCached = await getAllModels(db);
      setAllModels(allCached);
      Alert.alert('Models Updated', `Found ${models.length} available models.`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      Alert.alert('Failed to Fetch Models', message);
    } finally {
      setModelsLoading(false);
    }
  }, [db, selectedProvider]);

  const handleProviderChange = useCallback(
    async (newProvider: string) => {
      setProvider(newProvider);
      const pid = validateProviderId(newProvider);
      const apiKey = await getApiKey(pid);
      if (apiKey) {
        setModelsLoading(true);
        try {
          await fetchAndCacheModels(db, pid, apiKey);
        } catch (e) {
          console.error('Failed to fetch models on provider switch:', e);
        } finally {
          setModelsLoading(false);
        }
      }
    },
    [db],
  );

  const handleSave = useCallback(async () => {
    const trimmed = apiKeyInput.trim();
    if (!trimmed) {
      return;
    }
    await saveApiKey(selectedProvider, trimmed);
    setApiKeyInput('');
    await loadKeyStatus();

    setModelsLoading(true);
    try {
      await fetchAndCacheModels(db, selectedProvider, trimmed);
      const allCached = await getAllModels(db);
      setAllModels(allCached);

      const currentDefault = await getDefaultModelId();
      if (!currentDefault && allCached.length > 0) {
        const first = allCached[0];
        if (first) {
          await setDefaultModelId(first.id);
          setDefaultModelIdState(first.id);
        }
      }
    } catch (e) {
      console.error('Failed to fetch models after saving API key:', e);
    } finally {
      setModelsLoading(false);
    }

    Alert.alert('Saved', 'API key saved to iOS Keychain');
  }, [apiKeyInput, loadKeyStatus, selectedProvider, db]);

  const handleDelete = useCallback(async () => {
    await deleteApiKey(selectedProvider);
    await deleteCachedModelsByProvider(db, selectedProvider);
    const remaining = await getAllModels(db);
    setAllModels(remaining);

    const saved = await getDefaultModelId();
    if (saved && !remaining.some((m) => m.id === saved)) {
      let newDefault = '';
      if (remaining.length > 0) {
        const first = remaining[0];
        if (first) {
          newDefault = first.id;
        }
      }
      await setDefaultModelId(newDefault);
      setDefaultModelIdState(newDefault);
    }

    setMaskedKey('');
    setHasKey(false);
    Alert.alert('Removed', 'API key removed.');
  }, [selectedProvider, db]);

  const handleBaseUrlBlur = useCallback(async () => {
    const urlToSave = baseUrlInput.trim();
    if (urlToSave !== savedBaseUrl) {
      await saveBaseURL(selectedProvider, urlToSave);
      setSavedBaseUrl(urlToSave);
    }
  }, [baseUrlInput, savedBaseUrl, selectedProvider]);

  const currentPlaceholder = PROVIDERS.find((p) => p.id === selectedProvider)?.placeholder ?? '';

  return (
    <Host style={{ flex: 1 }} useViewportSizeMeasurement>
      <Form modifiers={[listStyle('insetGrouped')]}>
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
              Your API key is stored securely in iOS Keychain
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
            <SecureField
              placeholder={currentPlaceholder}
              onChangeText={setApiKeyInput}
              onSubmit={handleSave}
            />
          )}
          {!hasKey && (
            <Button
              label="Save API Key"
              onPress={handleSave}
              modifiers={[buttonStyle('borderedProminent')]}
            />
          )}
          <TextField
            key={`baseurl-${selectedProvider}`}
            defaultValue={savedBaseUrl}
            placeholder="https://api.example.com/v1 (optional)"
            onChangeText={setBaseUrlInput}
            onChangeFocus={(focused) => {
              if (!focused) {
                void handleBaseUrlBlur();
              }
            }}
            keyboardType="url"
            autocorrection={false}
          />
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

        <Section
          title="Default Model"
          footer={
            <Text modifiers={[foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}>
              Used when creating new chats
            </Text>
          }
        >
          {allModels.length > 0 ? (
            <Picker
              selection={defaultModelId}
              onSelectionChange={async (v) => {
                setDefaultModelIdState(v);
                await setDefaultModelId(v);
              }}
              label="Model"
            >
              {allModels.map((m) => (
                <Text key={m.id} modifiers={[tag(m.id)]}>
                  {`${m.provider} – ${m.name}`}
                </Text>
              ))}
            </Picker>
          ) : (
            <Text modifiers={[foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}>
              No models available. Fetch models above first.
            </Text>
          )}
        </Section>

        <Section
          title="Read Responses Aloud"
          footer={
            <Text modifiers={[foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}>
              Automatically speak AI responses using text-to-speech
            </Text>
          }
        >
          <Toggle
            label="Text-to-Speech"
            systemImage="speaker.wave.2"
            isOn={ttsEnabled}
            onIsOnChange={async (v) => {
              setTtsEnabledState(v);
              await setTtsEnabled(v);
            }}
          />
          {ttsEnabled && ttsVoices.length > 0 && (
            <Picker
              selection={ttsVoiceId}
              onSelectionChange={async (v) => {
                setTtsVoiceIdState(v);
                await setTtsVoice(v);
                Speech.speak('You have selected this voice.', { voice: v });
              }}
              label="Voice"
            >
              {ttsVoices.map((v) => (
                <Text key={v.identifier} modifiers={[tag(v.identifier)]}>
                  {`${v.name} (${v.language})`}
                </Text>
              ))}
            </Picker>
          )}
        </Section>

        <Section title="About">
          <Text>Open iOS AI</Text>
          <Text modifiers={[foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}>
            Version 1.0.0
          </Text>
        </Section>
      </Form>
    </Host>
  );
}
