import { Form, Host, Picker, Section, Text } from '@expo/ui/swift-ui';
import { foregroundStyle, listStyle, tag } from '@expo/ui/swift-ui/modifiers';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { AboutSection } from '@/components/settings/about-section';
import { ModelSection } from '@/components/settings/model-section';
import { ProviderConfigSection } from '@/components/settings/provider-config-section';
import { TtsSection } from '@/components/settings/tts-section';
import { LOCALES, type Locale } from '@/constants/locales';
import type { ModelOption } from '@/lib/models';
import { getAllModels } from '@/lib/models';
import {
  getNativeLanguage,
  getTargetLanguage,
  setNativeLanguage,
  setTargetLanguage,
} from '@/lib/secure-storage';

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const [allModels, setAllModels] = useState<ModelOption[]>([]);
  const [nativeLanguage, setNativeLanguageState] = useState<Locale | undefined>();
  const [targetLanguage, setTargetLanguageState] = useState<Locale | undefined>();

  const loadModels = useCallback(async () => {
    const models = await getAllModels(db);
    setAllModels(models);
  }, [db]);

  useEffect(() => {
    const loadLanguages = async () => {
      const [savedNative, savedTarget] = await Promise.all([
        getNativeLanguage(),
        getTargetLanguage(),
      ]);
      setNativeLanguageState(savedNative ?? undefined);
      setTargetLanguageState(savedTarget ?? undefined);
    };
    void loadLanguages();
  }, []);

  loadModels();

  return (
    <Host style={{ flex: 1 }} useViewportSizeMeasurement>
      <Form modifiers={[listStyle('insetGrouped')]}>
        <ProviderConfigSection onModelsUpdated={setAllModels} />
        <ModelSection allModels={allModels} />
        <TtsSection targetLanguage={targetLanguage} />
        <Section
          title="Languages"
          footer={
            <Text modifiers={[foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}>
              Set your native language and the language you are learning
            </Text>
          }
        >
          <Picker
            selection={nativeLanguage?.code ?? ''}
            onSelectionChange={async (v) => {
              const locale = LOCALES.find((l) => l.code === v);
              if (locale) {
                setNativeLanguageState(locale);
                await setNativeLanguage(locale);
              }
            }}
            label="Native Language"
          >
            {LOCALES.map((l) => (
              <Text key={l.code} modifiers={[tag(l.code)]}>
                {l.name}
              </Text>
            ))}
          </Picker>
          <Picker
            selection={targetLanguage?.code ?? ''}
            onSelectionChange={async (v) => {
              const locale = LOCALES.find((l) => l.code === v);
              if (locale) {
                setTargetLanguageState(locale);
                await setTargetLanguage(locale);
                const voices = await Speech.getAvailableVoicesAsync();
                const matching = voices.filter((voice) => voice.language === locale.code);
                if (matching.length > 0) {
                  const first = matching[0].identifier;
                  setTtsVoiceIdState(first);
                  await setTtsVoice(first);
                }
              }
            }}
            label="Target Language"
          >
            {LOCALES.map((l) => (
              <Text key={l.code} modifiers={[tag(l.code)]}>
                {l.name}
              </Text>
            ))}
          </Picker>
        </Section>
        <AboutSection />
      </Form>
    </Host>
  );
}
