import * as Speech from 'expo-speech';
import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';
import { Platform } from 'react-native';
import { getTargetLanguage, getTtsVoice } from '@/lib/secure-storage';

export const speak = async (text: string) => {
  // Fix: AVAudioSession can be left in .playAndRecord (from speech recognition)
  // or stale after Speech.stop(), routing TTS through the earpiece speaker.
  if (Platform.OS === 'ios') {
    ExpoSpeechRecognitionModule.setCategoryIOS({
      category: 'playback',
      categoryOptions: [],
      mode: 'spokenAudio',
    });
    ExpoSpeechRecognitionModule.setAudioSessionActiveIOS(true, {
      notifyOthersOnDeactivation: true,
    });
  }

  const voice = (await getTtsVoice()) ?? undefined;
  const targetLocale = await getTargetLanguage();
  return Speech.speak(text, {
    language: targetLocale?.code.split('-')[0],
    voice,
    // Secondary session fails to reconfigure after stop(); use the app session instead.
    useApplicationAudioSession: Platform.OS === 'ios',
  });
};
