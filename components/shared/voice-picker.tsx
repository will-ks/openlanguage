import { Picker, Section, Text } from '@expo/ui/swift-ui';
import { foregroundStyle, tag } from '@expo/ui/swift-ui/modifiers';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Locale } from '@/constants/locales';
import { getAvailableVoices, getVoicePreviewText, type Voice, VoiceQuality } from '@/lib/tts';

interface VoicePickerProps {
  locale: Locale;
  selection: string;
  onSelectionChange: (voiceId: string) => void;
  label?: string;
}

export function VoicePicker({
  locale,
  selection,
  onSelectionChange,
  label = 'Voice',
}: VoicePickerProps) {
  const [allVoices, setAllVoices] = useState<Voice[]>([]);
  const [loadingVoices, setLoadingVoices] = useState(true)
  const languageCode = locale.code;

  const voicesByQuality = useMemo(() => {
    const filtered = allVoices.filter((v) => v.language === languageCode);
    return filtered.reduce<Record<VoiceQuality, Voice[]>>(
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
  }, [allVoices, languageCode]);

  const loadVoices = useCallback(async () => {
      setLoadingVoices(true)
    const voices = await getAvailableVoices();
    setAllVoices(voices);
    setLoadingVoices(false)
  }, []);

  useEffect(() => {
    void loadVoices();
  }, [loadVoices]);

  const handleSelectionChange = useCallback(
     (voiceId: string) => {
      onSelectionChange(voiceId);
      const voice = allVoices.find((v) => v.identifier === voiceId);
      if (voice) {
         Speech.speak(getVoicePreviewText(voice, locale), {
          language: locale.code.split('-')[0],
          voice: voice.identifier,
        });
      }
    },
    [onSelectionChange, allVoices, locale],
  );

  const hasVoices = Object.values(voicesByQuality).some((v) => v.length > 0);

  if (loadingVoices) {
      return null
  }

  if (!hasVoices) {
    return (
      <Text
        modifiers={[foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}
      >{`No voices available for ${locale.name}`}</Text>
    );
  }

  return (
    <Picker
      selection={selection}
      onSelectionChange={(v) => void handleSelectionChange(v)}
      label={label}
    >
      {Object.entries(voicesByQuality).map(([quality, voices]) => {
        if (voices.length === 0) {
          return null;
        }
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
  );
}
