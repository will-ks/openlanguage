import { useState, useCallback } from 'react';
import {
    ExpoSpeechRecognitionModule,
    useSpeechRecognitionEvent,
} from 'expo-speech-recognition';
import { getTargetLanguage } from '@/lib/secure-storage';

interface UseSpeechToTextOptions {
    onResult: (transcript: string, isFinal: boolean) => void;
}

export function useSpeechToText({ onResult }: UseSpeechToTextOptions) {
    const [recognizing, setRecognizing] = useState(false);

    useSpeechRecognitionEvent('start', () => setRecognizing(true));
    useSpeechRecognitionEvent('end', () => setRecognizing(false));
    useSpeechRecognitionEvent('result', (event) => {
        const transcript = event.results[0]?.transcript ?? '';
        onResult(transcript, event.isFinal);
    });
    useSpeechRecognitionEvent('error', () => {});

    const start = useCallback(async () => {
        const result = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
        if (!result.granted) {
            return;
        }
        const target = await getTargetLanguage();
        ExpoSpeechRecognitionModule.start({
            lang: target?.code,
            interimResults: true,
            continuous: false,
            addsPunctuation: true
        });
    }, []);

    const stop = useCallback(() => {
        ExpoSpeechRecognitionModule.stop();
    }, []);

    return { recognizing, start, stop };
}
