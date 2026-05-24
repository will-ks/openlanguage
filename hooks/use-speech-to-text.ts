import { useState, useCallback } from 'react';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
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
  useSpeechRecognitionEvent('error', () => {});

  const start = useCallback(async () => {
    const result = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!result.granted) {
      throw new SpeechRecognitionPermissionNotGrantedError();
    }
    const target = await getTargetLanguage();
    ExpoSpeechRecognitionModule.start({
      lang: target?.code,
      interimResults: true,
      continuous: false,
      addsPunctuation: true,
    });
  }, []);

  const stop = useCallback(() => {
    ExpoSpeechRecognitionModule.stop();
  }, []);

  return { recognizing, start, stop };
}
