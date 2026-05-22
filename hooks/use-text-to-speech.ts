import * as Speech from 'expo-speech';

import { getTargetLanguage, getTtsEnabled, getTtsVoice } from '@/lib/secure-storage';

export function useTextToSpeech() {
  const speak = async (textParts: string[]) => {
    const ttsOn = await getTtsEnabled();
    if (!ttsOn) {
      return;
    }

    const text = textParts.join(' ');
    if (!text) {
      return;
    }

    const voice = (await getTtsVoice()) ?? undefined;
    const target = await getTargetLanguage();
    await Speech.speak(text, { voice, language: target?.code });
  };

  const stopSpeaking = async () => {
    await Speech.stop();
  };

  return { speak, stopSpeaking };
}
