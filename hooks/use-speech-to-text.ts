import { useState, useCallback } from 'react';
import {
    ExpoSpeechRecognitionModule,
    useSpeechRecognitionEvent,
} from 'expo-speech-recognition';

interface UseSpeechToTextOptions {
    onResult: (transcript: string, isFinal: boolean) => void;
}

export function useSpeechToText({ onResult }: UseSpeechToTextOptions) {
    const [recognizing, setRecognizing] = useState(false);

    useSpeechRecognitionEvent('start', () => setRecognizing(true));
    useSpeechRecognitionEvent('end', () => setRecognizing(false));
    useSpeechRecognitionEvent('result', (event) => {
        console.log('speech event', event)
        const transcript = event.results[0]?.transcript ?? '';
        onResult(transcript, event.isFinal);
    });
    useSpeechRecognitionEvent('error', (event) => {
        console.warn('Speech recognition error:', event.error, event.message);
    });

    const start = useCallback(async () => {
        const result = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
        if (!result.granted) {
            return;
        }
        ExpoSpeechRecognitionModule.start({
            lang: 'en-US',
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
