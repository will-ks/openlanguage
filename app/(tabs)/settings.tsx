import { Button, Form, Host, Section, Text, Toggle } from '@expo/ui/swift-ui';
import { foregroundStyle, listStyle } from '@expo/ui/swift-ui/modifiers';
import { useSQLiteContext } from 'expo-sqlite';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useState } from 'react';
import { ModelSection } from '@/components/settings/model-section';
import { ProviderConfigSection } from '@/components/settings/provider-config-section';
import { TtsSection } from '@/components/settings/tts-section';
import { LanguagePicker } from '@/components/shared/language-picker';
import type { Locale } from '@/constants/locales';
import type { ModelOption } from '@/lib/models';
import { getAllModels } from '@/lib/models';
import {
  getCorrectMe,
  getNativeLanguage,
  getTargetLanguage,
  setCorrectMe,
  setNativeLanguage,
  setTargetLanguage,
} from '@/lib/secure-storage';

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const [allModels, setAllModels] = useState<ModelOption[]>([]);
  const [nativeLanguage, setNativeLanguageState] = useState<Locale | undefined>();
  const [targetLanguage, setTargetLanguageState] = useState<Locale | undefined>();
  const [correctMe, setCorrectMeState] = useState(true);

  const loadModels = useCallback(async () => {
    const models = await getAllModels(db);
    setAllModels(models);
  }, [db]);

  useEffect(() => {
    const loadLanguages = async () => {
      const [savedNative, savedTarget, savedCorrect] = await Promise.all([
        getNativeLanguage(),
        getTargetLanguage(),
        getCorrectMe(),
      ]);
      setNativeLanguageState(savedNative ?? undefined);
      setTargetLanguageState(savedTarget ?? undefined);
      setCorrectMeState(savedCorrect);
    };
    void loadLanguages();
  }, []);

  useEffect(() => {
    void loadModels();
  }, [loadModels]);

  return (
    <Host style={{ flex: 1 }} useViewportSizeMeasurement>
      <Form modifiers={[listStyle('insetGrouped')]}>
        <ProviderConfigSection onModelsUpdated={setAllModels} />
        <ModelSection allModels={allModels} />
        <Section
          title="Languages"
          footer={
            <Text modifiers={[foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}>
              Set your native language and the language you are learning
            </Text>
          }
        >
          <LanguagePicker
            selection={nativeLanguage?.code ?? ''}
            onSelectionChange={async (locale) => {
              setNativeLanguageState(locale);
              await setNativeLanguage(locale);
            }}
            label="Native Language"
          />
          <LanguagePicker
            selection={targetLanguage?.code ?? ''}
            onSelectionChange={async (locale) => {
              setTargetLanguageState(locale);
              await setTargetLanguage(locale);
            }}
            label="Target Language"
          />
        </Section>
        {targetLanguage && <TtsSection locale={targetLanguage} />}
        <Section title={'Learning Preferences'}>
          <Toggle
            label={'Correct my mistakes'}
            isOn={correctMe}
            onIsOnChange={async (v) => {
              setCorrectMeState(v);
              await setCorrectMe(v);
            }}
          />
        </Section>
        <Section
          title="Privacy"
          footer={
            <Text modifiers={[foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}>
              OpenLanguage collects nothing. No analytics. No tracking.
            </Text>
          }
        >
          <Button
            label="Privacy Policy"
            onPress={() =>
              void WebBrowser.openBrowserAsync(
                'https://raw.githubusercontent.com/challenga-org/openlanguage/refs/heads/main/assets/app-store-privacy-policy.md',
              )
            }
          />
        </Section>
      </Form>
    </Host>
  );
}
