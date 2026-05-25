import * as Speech from 'expo-speech';
import { Platform } from 'react-native';
import type { Locale } from '@/constants/locales';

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

export const getVoicePreviewText = (voice: Voice, locale: Locale): string => {
  switch (locale.code) {
    case 'en-AU':
    case 'en-IN':
    case 'en-IE':
    case 'en-ZA':
    case 'en-GB':
    case 'en-US':
      return `Hi, I'm ${voice.shortName}`;
    case 'ca-ES':
      return `Hola, em dic ${voice.shortName}`;
    case 'zh-CN':
    case 'zh-TW':
      return `你好，我是${voice.shortName}`;
    case 'hr-HR':
      return `Bok, ja sam ${voice.shortName}`;
    case 'cs-CZ':
      return `Ahoj, jsem ${voice.shortName}`;
    case 'da-DK':
      return `Hej, jeg hedder ${voice.shortName}`;
    case 'nl-BE':
    case 'nl-NL':
      return `Hallo, ik ben ${voice.shortName}`;
    case 'fi-FI':
      return `Hei, olen ${voice.shortName}`;
    case 'fr-CA':
    case 'fr-FR':
      return `Bonjour, je m'appelle ${voice.shortName}`;
    case 'de-DE':
      return `Hallo, ich bin ${voice.shortName}`;
    case 'el-GR':
      return `Γεια, είμαι ${voice.shortName}`;
    case 'he-IL':
      return `שלום, אני ${voice.shortName}`;
    case 'hi-IN':
      return `नमस्ते, मैं ${voice.shortName} हूँ`;
    case 'hu-HU':
      return `Szia, ${voice.shortName} vagyok`;
    case 'id-ID':
      return `Halo, saya ${voice.shortName}`;
    case 'it-IT':
      return `Ciao, sono ${voice.shortName}`;
    case 'ja-JP':
      return `こんにちは、${voice.shortName}です`;
    case 'ko-KR':
      return `안녕하세요, ${voice.shortName}입니다`;
    case 'ms-MY':
      return `Hai, saya ${voice.shortName}`;
    case 'nb-NO':
      return `Hei, jeg heter ${voice.shortName}`;
    case 'pl-PL':
      return `Cześć, jestem ${voice.shortName}`;
    case 'pt-BR':
      return `Olá, eu sou ${voice.shortName}`;
    case 'pt-PT':
      return `Olá, chamo-me ${voice.shortName}`;
    case 'ro-RO':
      return `Salut, eu sunt ${voice.shortName}`;
    case 'ru-RU':
      return `Привет, я ${voice.shortName}`;
    case 'sk-SK':
      return `Ahoj, som ${voice.shortName}`;
    case 'es-MX':
    case 'es-ES':
      return `Hola, soy ${voice.shortName}`;
    case 'sv-SE':
      return `Hej, jag heter ${voice.shortName}`;
    case 'th-TH':
      return `สวัสดี ฉันชื่อ${voice.shortName}`;
    case 'tr-TR':
      return `Merhaba, ben ${voice.shortName}`;
    case 'uk-UA':
      return `Привіт, я ${voice.shortName}`;
    case 'vi-VN':
      return `Xin chào, tôi là ${voice.shortName}`;
    default:
      return voice.shortName;
  }
};

export const getVoicePreviewText = (voice: Voice, locale: Locale): string => {
  switch (locale.code) {
    case 'en-AU':
    case 'en-IN':
    case 'en-IE':
    case 'en-ZA':
    case 'en-GB':
    case 'en-US':
      return `Hi, I'm ${voice.shortName}`;
    case 'ca-ES':
      return `Hola, em dic ${voice.shortName}`;
    case 'zh-CN':
    case 'zh-TW':
      return `你好，我是${voice.shortName}`;
    case 'hr-HR':
      return `Bok, ja sam ${voice.shortName}`;
    case 'cs-CZ':
      return `Ahoj, jsem ${voice.shortName}`;
    case 'da-DK':
      return `Hej, jeg hedder ${voice.shortName}`;
    case 'nl-BE':
    case 'nl-NL':
      return `Hallo, ik ben ${voice.shortName}`;
    case 'fi-FI':
      return `Hei, olen ${voice.shortName}`;
    case 'fr-CA':
    case 'fr-FR':
      return `Bonjour, je m'appelle ${voice.shortName}`;
    case 'de-DE':
      return `Hallo, ich bin ${voice.shortName}`;
    case 'el-GR':
      return `Γεια, είμαι ${voice.shortName}`;
    case 'he-IL':
      return `שלום, אני ${voice.shortName}`;
    case 'hi-IN':
      return `नमस्ते, मैं ${voice.shortName} हूँ`;
    case 'hu-HU':
      return `Szia, ${voice.shortName} vagyok`;
    case 'id-ID':
      return `Halo, saya ${voice.shortName}`;
    case 'it-IT':
      return `Ciao, sono ${voice.shortName}`;
    case 'ja-JP':
      return `こんにちは、${voice.shortName}です`;
    case 'ko-KR':
      return `안녕하세요, ${voice.shortName}입니다`;
    case 'ms-MY':
      return `Hai, saya ${voice.shortName}`;
    case 'nb-NO':
      return `Hei, jeg heter ${voice.shortName}`;
    case 'pl-PL':
      return `Cześć, jestem ${voice.shortName}`;
    case 'pt-BR':
      return `Olá, eu sou ${voice.shortName}`;
    case 'pt-PT':
      return `Olá, chamo-me ${voice.shortName}`;
    case 'ro-RO':
      return `Salut, eu sunt ${voice.shortName}`;
    case 'ru-RU':
      return `Привет, я ${voice.shortName}`;
    case 'sk-SK':
      return `Ahoj, som ${voice.shortName}`;
    case 'es-MX':
    case 'es-ES':
      return `Hola, soy ${voice.shortName}`;
    case 'sv-SE':
      return `Hej, jag heter ${voice.shortName}`;
    case 'th-TH':
      return `สวัสดี ฉันชื่อ${voice.shortName}`;
    case 'tr-TR':
      return `Merhaba, ben ${voice.shortName}`;
    case 'uk-UA':
      return `Привіт, я ${voice.shortName}`;
    case 'vi-VN':
      return `Xin chào, tôi là ${voice.shortName}`;
    default:
      return voice.shortName;
  }
};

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
