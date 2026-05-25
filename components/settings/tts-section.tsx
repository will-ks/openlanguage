import { Picker, Section, Text, Toggle } from '@expo/ui/swift-ui';
import { foregroundStyle, tag } from '@expo/ui/swift-ui/modifiers';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { Locale } from '@/constants/locales';
import { speak } from '@/lib/speech';
import { getTtsEnabled, getTtsVoice, setTtsEnabled, setTtsVoice } from '@/lib/secure-storage';
import { getAvailableVoices, type Voice, VoiceQuality } from '@/lib/tts';

const getVoicePreviewText = (voice: Voice, locale: Locale) => {
  switch (locale.code) {
    // English
    case 'en-AU':
    case 'en-IN':
    case 'en-IE':
    case 'en-ZA':
    case 'en-GB':
    case 'en-US':
      return `Hi, I'm ${voice.shortName}`;

    // Catalan
    case 'ca-ES':
      return `Hola, em dic ${voice.shortName}`;

    // Chinese (Simplified)
    case 'zh-CN':
      return `你好，我是${voice.shortName}`;

    // Chinese (Traditional)
    case 'zh-TW':
      return `你好，我是${voice.shortName}`;

    // Croatian
    case 'hr-HR':
      return `Bok, ja sam ${voice.shortName}`;

    // Czech
    case 'cs-CZ':
      return `Ahoj, jsem ${voice.shortName}`;

    // Danish
    case 'da-DK':
      return `Hej, jeg hedder ${voice.shortName}`;

    // Dutch
    case 'nl-BE':
    case 'nl-NL':
      return `Hallo, ik ben ${voice.shortName}`;

    // Finnish
    case 'fi-FI':
      return `Hei, olen ${voice.shortName}`;

    // French
    case 'fr-CA':
    case 'fr-FR':
      return `Bonjour, je m'appelle ${voice.shortName}`;

    // German
    case 'de-DE':
      return `Hallo, ich bin ${voice.shortName}`;

    // Greek
    case 'el-GR':
      return `Γεια, είμαι ${voice.shortName}`;

    // Hebrew
    case 'he-IL':
      return `שלום, אני ${voice.shortName}`;

    // Hindi
    case 'hi-IN':
      return `नमस्ते, मैं ${voice.shortName} हूँ`;

    // Hungarian
    case 'hu-HU':
      return `Szia, ${voice.shortName} vagyok`;

    // Indonesian
    case 'id-ID':
      return `Halo, saya ${voice.shortName}`;

    // Italian
    case 'it-IT':
      return `Ciao, sono ${voice.shortName}`;

    // Japanese
    case 'ja-JP':
      return `こんにちは、${voice.shortName}です`;

    // Korean
    case 'ko-KR':
      return `안녕하세요, ${voice.shortName}입니다`;

    // Malay
    case 'ms-MY':
      return `Hai, saya ${voice.shortName}`;

    // Norwegian Bokmål
    case 'nb-NO':
      return `Hei, jeg heter ${voice.shortName}`;

    // Polish
    case 'pl-PL':
      return `Cześć, jestem ${voice.shortName}`;

    // Portuguese
    case 'pt-BR':
      return `Olá, eu sou ${voice.shortName}`;
    case 'pt-PT':
      return `Olá, chamo-me ${voice.shortName}`;

    // Romanian
    case 'ro-RO':
      return `Salut, eu sunt ${voice.shortName}`;

    // Russian
    case 'ru-RU':
      return `Привет, я ${voice.shortName}`;

    // Slovak
    case 'sk-SK':
      return `Ahoj, som ${voice.shortName}`;

    // Spanish
    case 'es-MX':
    case 'es-ES':
      return `Hola, soy ${voice.shortName}`;

    // Swedish
    case 'sv-SE':
      return `Hej, jag heter ${voice.shortName}`;

    // Thai
    case 'th-TH':
      return `สวัสดี ฉันชื่อ${voice.shortName}`;

    // Turkish
    case 'tr-TR':
      return `Merhaba, ben ${voice.shortName}`;

    // Ukrainian
    case 'uk-UA':
      return `Привіт, я ${voice.shortName}`;

    // Vietnamese
    case 'vi-VN':
      return `Xin chào, tôi là ${voice.shortName}`;

    // Fallback
    default:
      return voice.shortName;
  }
};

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
