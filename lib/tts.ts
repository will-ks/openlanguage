import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

export enum VoiceQuality {
  Low = 'Low',
  Default = 'Default',
  Enhanced = 'Enhanced',
  Premium = 'Premium',
}

export type Voice = {
  identifier: string;
  name: string;
  shortName: string;
  quality: VoiceQuality;
  language: string;
};

const foo = [
  'com.apple.voice.compact.en-GB.Daniel',
  'com.apple.voice.premium.en-GB.Malcolm',
  'com.apple.eloquence.en-GB.Eddy',
  'com.apple.voice.super-compact.en-AU.Karen',
  'com.apple.voice.enhanced.en-GB-u-sd-gbsct.Fiona',
  'com.apple.speech.synthesis.voice.Albert',
  'com.apple.ttsbundle.siri_Nicky_en-US_compact',
];

export const getAvailableVoices = async (): Promise<Voice[]> => {
  const voices = await Speech.getAvailableVoicesAsync();
  if (Platform.OS === 'ios') {
    return voices.map((voice) => {
      const quality = (() => {
        // Determine quality from the identifier, as expo-speech only exposes two quality values, default and enhanced.
        // Also, iOS seems to be inconsistent in labelling voice quality via the native AVSpeechSynthesisVoiceQuality anyway- sometimes premium voices are labelled as default quality.
        // This approach seems to be stable as far as I can tell. Example voice identifiers:
        // 'com.apple.voice.compact.en-GB.Daniel',
        // 'com.apple.voice.premium.en-GB.Malcolm',
        // 'com.apple.eloquence.en-GB.Eddy',
        // 'com.apple.voice.super-compact.en-AU.Karen',
        // 'com.apple.voice.enhanced.en-GB-u-sd-gbsct.Fiona',
        // 'com.apple.speech.synthesis.voice.Albert',
        // 'com.apple.ttsbundle.siri_Nicky_en-US_compact',
        if (
          voice.identifier.startsWith('com.apple.eloquence.') ||
          voice.identifier.startsWith('com.apple.speech.synthesis')
        ) {
          return VoiceQuality.Low;
        }
        if (voice.identifier.startsWith('com.apple.voice.premium.')) {
          return VoiceQuality.Premium;
        }
        if (voice.identifier.startsWith('com.apple.voice.enhanced')) {
          return VoiceQuality.Enhanced;
        }
        return VoiceQuality.Default;
      })();

      const shortName = (() => {
        // The name available from voice.name includes suffixes like "(Premium)" which vary between languages.
        // We extract a shortName by taking the last part of the identifier, which is almost always the real name.
        // We need to special case legacy Siri voices, which don't follow the pattern.
        const rawNameFromIdentifier = voice.identifier.split('.').pop();
        return !rawNameFromIdentifier || rawNameFromIdentifier.startsWith('siri_')
          ? voice.name
          : rawNameFromIdentifier;
      })();

      return {
        ...voice,
        shortName,
        quality,
      };
    });
  }
  // TODO: No platforms other than iOS are supported yet
  return voices.map((voice) => ({
    ...voice,
    shortName: voice.name,
  }));
};
