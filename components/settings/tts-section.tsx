import { Picker, Section, Text, Toggle } from '@expo/ui/swift-ui';
import { foregroundStyle, tag } from '@expo/ui/swift-ui/modifiers';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { getTtsEnabled, getTtsVoice, setTtsEnabled, setTtsVoice } from '@/lib/secure-storage';
import { getCurrentLanguage } from '@/lib/locales';
import { getAvailableVoices, type Voice, VoiceQuality } from '@/lib/tts';

const getVoicePreviewText = (voice: Voice) => {
  const currentLanguage = getCurrentLanguage();
  switch (currentLanguage) {
    case 'en':
      return `Hi, I'm ${voice.shortName}`;
    default:
      return voice.shortName;
  }
};

export function TtsSection() {
  const [ttsEnabled, setTtsEnabledState] = useState(false);
  const [ttsVoices, setTtsVoices] = useState<Voice[]>([]);
  const [ttsVoiceId, setTtsVoiceIdState] = useState<string>('');
  const currentLanguageTtsVoicesByQuality = useMemo(() => {
    const currentLanguageTtsVoices = ttsVoices.filter((v) =>
      v.language.startsWith(`${getCurrentLanguage()}-`),
    );
    return currentLanguageTtsVoices.reduce<Record<VoiceQuality, Voice[]>>(
      (acc, curr) => {
        acc[curr.quality].push(curr);
        return acc;
      },
      {
        [VoiceQuality.Premium]: [],
        [VoiceQuality.Enhanced]: [],
        [VoiceQuality.Default]: [],
        [VoiceQuality.Low]: [],
      },
    );
  }, [ttsVoices]);

  const refreshAvailableVoices = useCallback(async () => {
    const voices = await getAvailableVoices();
    setTtsVoices(voices);
  }, []);

  useEffect(() => {
    const load = async () => {
      const [tts, savedVoiceId] = await Promise.all([getTtsEnabled(), getTtsVoice()]);
      setTtsEnabledState(tts);
      setTtsVoiceIdState(savedVoiceId ?? '');
      await refreshAvailableVoices();
    };
    void load();
  }, [refreshAvailableVoices]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void refreshAvailableVoices();
      }
    });
    return () => sub.remove();
  }, [refreshAvailableVoices]);

  return (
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
      {ttsEnabled && (
        <Picker
          selection={ttsVoiceId}
          onSelectionChange={async (voiceId) => {
            setTtsVoiceIdState(voiceId);
            await setTtsVoice(voiceId);
            const voice = ttsVoices.find((v) => v.identifier === voiceId);
            if (voice) {
              Speech.speak(getVoicePreviewText(voice), { voice: voice.identifier });
            }
          }}
          label="Voice"
        >
          {Object.entries(currentLanguageTtsVoicesByQuality).map(([quality, voices]) => {
            return (
              <Section key={quality} title={`${quality} quality`}>
                {voices.map((v) => (
                  <Text key={v.identifier} modifiers={[tag(v.identifier)]}>
                    {v.shortName}
                  </Text>
                ))}
              </Section>
            );
          })}
        </Picker>
      )}
    </Section>
  );
}
