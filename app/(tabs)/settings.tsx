import { Form, Host, Picker, Section, Text, TextField, Toggle } from '@expo/ui/swift-ui';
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
  getCorrectMe,
  setCorrectMe,
  getSkillLevel,
  setSkillLevel,
  getFocus,
  setFocus,
  getUsername,
  setUsername,
  type SkillLevel,
  type Focus,
} from '@/lib/secure-storage';

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const [allModels, setAllModels] = useState<ModelOption[]>([]);
  const [nativeLanguage, setNativeLanguageState] = useState<Locale | undefined>();
  const [targetLanguage, setTargetLanguageState] = useState<Locale | undefined>();
  const [skillLevel, setSkillLevelState] = useState<SkillLevel>('beginner');
  const [correctMe, setCorrectMeState] = useState(true);
  const [focus, setFocusState] = useState<Focus>('all');
  const [username, setUsernameState] = useState('');

  const loadModels = useCallback(async () => {
    const models = await getAllModels(db);
    setAllModels(models);
  }, [db]);

  useEffect(() => {
    const loadLanguages = async () => {
      const [savedNative, savedTarget, savedSkill, savedCorrect, savedFocus, savedUsername] =
        await Promise.all([
          getNativeLanguage(),
          getTargetLanguage(),
          getSkillLevel(),
          getCorrectMe(),
          getFocus(),
          getUsername(),
        ]);
      setNativeLanguageState(savedNative ?? undefined);
      setTargetLanguageState(savedTarget ?? undefined);
      setSkillLevelState(savedSkill);
      setCorrectMeState(savedCorrect);
      setFocusState(savedFocus);
      setUsernameState(savedUsername ?? '');
    };
    void loadLanguages();
  }, []);

  useEffect(() => {
    void loadModels();
  }, [loadModels]);

  void loadModels();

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
        <Section title={'Learning'}>
          <Picker
            selection={skillLevel}
            onSelectionChange={async (v) => {
              setSkillLevelState(v as SkillLevel);
              await setSkillLevel(v as SkillLevel);
            }}
            label="Skill Level"
          >
            <Text modifiers={[tag('beginner')]}>Beginner</Text>
            <Text modifiers={[tag('intermediate')]}>Intermediate</Text>
            <Text modifiers={[tag('advanced')]}>Advanced</Text>
          </Picker>
          <Picker
            selection={focus}
            onSelectionChange={async (v) => {
              setFocusState(v as Focus);
              await setFocus(v as Focus);
            }}
            label={'Primary focus'}
          >
            <Text modifiers={[tag('vocabulary')]}>Vocabulary</Text>
            <Text modifiers={[tag('grammar')]}>Grammar</Text>
            <Text modifiers={[tag('speaking')]}>Speaking</Text>
            <Text modifiers={[tag('listening')]}>Listening</Text>
            <Text modifiers={[tag('all')]}>All</Text>
          </Picker>
          <Toggle
            label={'Correct my mistakes'}
            isOn={correctMe}
            onIsOnChange={async (v) => {
              setCorrectMeState(v);
              await setCorrectMe(v);
            }}
          />
          <TextField
            defaultValue={username}
            placeholder="Your name (optional)"
            onChangeText={async (v) => {
              setUsernameState(v);
              await setUsername(v);
            }}
          />
        </Section>

        <AboutSection />
      </Form>
    </Host>
  );
}
