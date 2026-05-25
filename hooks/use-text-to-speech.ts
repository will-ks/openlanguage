import * as Speech from 'expo-speech';

import { speak } from '@/lib/speech';
import { getTtsEnabled } from '@/lib/secure-storage';

export function useTextToSpeech() {
  const speakText = async (textParts: string[]) => {
    const ttsOn = await getTtsEnabled();
    if (!ttsOn) {
      return;
    }

    const text = textParts.join(' ');
    if (!text) {
      return;
    }

    await speak(text);
  };

  const stopSpeaking = async () => {
    const speaking = await Speech.isSpeakingAsync();
    if (speaking) {
      await Speech.stop();
    }
  };

  return { speak: speakText, stopSpeaking };
}
