import { Picker, Section, Text, Toggle } from '@expo/ui/swift-ui';
import { foregroundStyle, tag } from '@expo/ui/swift-ui/modifiers';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { Locale } from '@/constants/locales';
import { getTtsEnabled, getTtsVoice, setTtsEnabled, setTtsVoice } from '@/lib/secure-storage';
import { speak } from '@/lib/speech';
import { getAvailableVoices, getVoicePreviewText, type Voice, VoiceQuality } from '@/lib/tts';

interface TtsSectionProps {
  targetLanguage: Locale;
}

export function TtsSection({ targetLanguage }: TtsSectionProps) {
  const [ttsEnabled, setTtsEnabledState] = useState(false);
  const [ttsVoices, setTtsVoices] = useState<Voice[]>([]);
  const [ttsVoiceId, setTtsVoiceIdState] = useState<string>('');
  const targetLangCode = targetLanguage.code;
  const prevTargetLangCode = useRef<string | undefined>(undefined);

  const currentLanguageTtsVoicesByQuality = useMemo(() => {
    const currentLanguageTtsVoices = ttsVoices.filter((v) => v.language === targetLangCode);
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
  }, [ttsVoices, targetLangCode]);

  const refreshAvailableVoices = useCallback(async () => {
    const voices = await getAvailableVoices();
    setTtsVoices(voices.filter((v) => v.language === targetLangCode));
  }, [targetLangCode]);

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

  useEffect(() => {
    if (prevTargetLangCode.current === undefined) {
      prevTargetLangCode.current = targetLangCode;
      return;
    }
    if (prevTargetLangCode.current === targetLangCode) {
      return;
    }
    prevTargetLangCode.current = targetLangCode;

    const autoSwitchVoice = async () => {
      const voices = await Speech.getAvailableVoicesAsync();
      const matching = voices.filter((v) => v.language === targetLangCode);
      if (matching.length > 0 && matching[0]) {
        setTtsVoiceIdState(matching[0].identifier);
        await setTtsVoice(matching[0].identifier);
      }
    };
    void autoSwitchVoice();
  }, [targetLangCode]);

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
              await speak(getVoicePreviewText(voice, targetLanguage));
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
