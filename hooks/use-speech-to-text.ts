import { useState, useCallback } from 'react';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { Platform } from 'react-native';
import { getTargetLanguage } from '@/lib/secure-storage';

interface UseSpeechToTextOptions {
  onResult: (transcript: string, isFinal: boolean) => void;
  onEnd?: () => void;
}

class SpeechRecognitionPermissionNotGrantedError extends Error {
  code = 'speech-recognition-permission-not-granted';
}

export function useSpeechToText({ onResult, onEnd }: UseSpeechToTextOptions) {
  const [recognizing, setRecognizing] = useState(false);

  useSpeechRecognitionEvent('start', () => {
    setRecognizing(true);
  });
  useSpeechRecognitionEvent('end', () => {
    setRecognizing(false);
    onEnd?.();
  });
  useSpeechRecognitionEvent('result', (event) => {
    const transcript = event.results[0]?.transcript ?? '';
    onResult(transcript, event.isFinal);
  });
  useSpeechRecognitionEvent('error', (event) => {
    console.warn('Speech recognition error:', event.error, event.message);
  });

  const start = useCallback(async () => {
    const result = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!result.granted) {
      throw new SpeechRecognitionPermissionNotGrantedError();
    }

    if (Platform.OS === 'ios') {
      ExpoSpeechRecognitionModule.setCategoryIOS({
        category: 'playAndRecord',
        categoryOptions: ['defaultToSpeaker'],
        mode: 'measurement',
      });
      ExpoSpeechRecognitionModule.setAudioSessionActiveIOS(true, {
        notifyOthersOnDeactivation: true,
      });
    }

    const target = await getTargetLanguage();
    ExpoSpeechRecognitionModule.start({
      lang: target?.code,
      interimResults: true,
      continuous: true,
      addsPunctuation: true,
    });
  }, []);

  const stop = useCallback(() => {
    ExpoSpeechRecognitionModule.stop();
  }, []);

  return { recognizing, start, stop };
}
