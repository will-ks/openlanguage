import { Button, Picker, Section, Text, VStack } from '@expo/ui/swift-ui';
import { foregroundStyle, tag } from '@expo/ui/swift-ui/modifiers';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useInfoModal } from '@/components/context/info-modal';
import type { Locale } from '@/constants/locales';
import { getAvailableVoices, getVoicePreviewText, type Voice, VoiceQuality } from '@/lib/tts';
import { Alert } from 'react-native';
import * as Linking from 'expo-linking';

interface VoicePickerProps {
  locale: Locale;
  selection: string;
  onSelectionChange: (voiceId: string) => void;
  label?: string;
}

const openVoicesSettings = async () => {
  try {
    // iOS 18+ — official scheme
    const ios18Url = 'settings-navigation://com.apple.Settings.Accessibility/SPEECH_TITLE';

    const canOpenNew = await Linking.canOpenURL(ios18Url);
    if (canOpenNew) {
      await Linking.openURL(ios18Url);
      return;
    }

    // iOS 13–17 — legacy scheme
    const legacyUrl = 'App-Prefs:root=General&path=ACCESSIBILITY&path=SPEECH_TITLE';
    const canOpenLegacy = await Linking.canOpenURL(legacyUrl);
    if (canOpenLegacy) {
      await Linking.openURL(legacyUrl);
      return;
    }

    throw new Error('No known supported schemes');
  } catch (error) {
    console.error(error);
    // Final fallback: open your app's own settings
    try {
      await Linking.openSettings();
    } catch (error) {
      console.error("Couldn't launch fallback", error);
      Alert.alert(
        'Error',
        'Could not open Accessibility settings. Please open Settings app yourself.',
      );
    }
  }
};

export function VoicePicker({
  locale,
  selection,
  onSelectionChange,
  label = 'Voice',
}: VoicePickerProps) {
  const [allVoices, setAllVoices] = useState<Voice[]>([]);
  const [loadingVoices, setLoadingVoices] = useState(true);
  const { show: showModal } = useInfoModal();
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
    setLoadingVoices(true);
    const voices = await getAvailableVoices();
    setAllVoices(voices);
    setLoadingVoices(false);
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
    return null;
  }

  if (!hasVoices) {
    return (
      <Text
        modifiers={[foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}
      >{`No voices available for ${locale.name}`}</Text>
    );
  }

  return (
    <>
      <Picker
        selection={selection}
        onSelectionChange={(v) => void handleSelectionChange(v)}
        label={label}
      >
        {!selection && <Text modifiers={[tag('')]}>Select a voice</Text>}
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
      <VStack spacing={16} alignment={'leading'}>
        {voicesByQuality.Premium.length + voicesByQuality.Enhanced.length === 0 && (
          <>
            <Text modifiers={[foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}>
              {`Note: You have no high quality voices installed for ${locale.name}`}.
            </Text>
            <Text modifiers={[foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}>
              {`Press below to find out how to install one`}.
            </Text>
          </>
        )}
        <Button
          label={'Install More Voices'}
          onPress={() =>
            showModal(
              'Install More Voices',
              <VStack spacing={16} alignment={'leading'}>
                <Text>To install more voices, follow these steps:</Text>
                <Text>1. Open the Settings app and navigate to Accessibility.</Text>
                <Text>2. Then navigate to Spoken Content (or Read & Speak).</Text>
                <Text>3. Then navigate to Voices.</Text>
                <Text>4. Tap the language you want.</Text>
                <Text>5. Tap the download icon of the voice you want to install.</Text>
                <Text>Look for "(Premium)" or "(Enhanced)" voices for the best quality.</Text>
                <Text>Siri voices are not usable, unfortunately.</Text>
                <Button
                  label={'Open Settings To Install More Voices  '}
                  onPress={openVoicesSettings}
                />
              </VStack>,
            )
          }
        />
      </VStack>
    </>
  );
}
