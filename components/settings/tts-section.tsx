import { Section, Text, Toggle } from '@expo/ui/swift-ui';
import { foregroundStyle } from '@expo/ui/swift-ui/modifiers';
import * as Speech from 'expo-speech';
import { useEffect, useRef, useState } from 'react';
import type { Locale } from '@/constants/locales';
import { VoicePicker } from '@/components/shared/voice-picker';
import { getTtsEnabled, getTtsVoice, setTtsEnabled, setTtsVoice } from '@/lib/secure-storage';

interface TtsSectionProps {
    locale: Locale;
}

export function TtsSection({ locale }: TtsSectionProps) {
    const [ttsEnabled, setTtsEnabledState] = useState(false);
    const [ttsVoiceId, setTtsVoiceIdState] = useState('');
    const localeLangCode = locale.code;
    const prevLocaleLangCode = useRef<string | undefined>(undefined);

    useEffect(() => {
        const load = async () => {
            const [tts, savedVoiceId] = await Promise.all([getTtsEnabled(), getTtsVoice()]);
            setTtsEnabledState(tts);
            setTtsVoiceIdState(savedVoiceId ?? '');
        };
        void load();
    }, []);

    useEffect(() => {
        if (prevLocaleLangCode.current === undefined) {
            prevLocaleLangCode.current = localeLangCode;
            return;
        }
        if (prevLocaleLangCode.current === localeLangCode) {
            return;
        }
        prevLocaleLangCode.current = localeLangCode;

        const autoSwitchVoice = async () => {
            const voices = await Speech.getAvailableVoicesAsync();
            const matching = voices.filter((v) => v.language === localeLangCode);
            if (matching.length > 0 && matching[0]) {
                setTtsVoiceIdState(matching[0].identifier);
                await setTtsVoice(matching[0].identifier);
            }
        };
        void autoSwitchVoice();
    }, [localeLangCode]);

    return (
        <Section
            title="Read Responses Aloud"
            footer={
                <Text modifiers={[foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}>
                    Automatically speak AI responses using text-to-speech
                </Text>
            }
        >
            <Toggle
                label="Text-to-Speech"
                systemImage="speaker.wave.2"
                isOn={ttsEnabled}
                onIsOnChange={async (v) => {
                    setTtsEnabledState(v);
                    await setTtsEnabled(v);
                }}
            />
            {ttsEnabled && (
                <VoicePicker
                    locale={locale}
                    selection={ttsVoiceId}
                    onSelectionChange={async (voiceId) => {
                        setTtsVoiceIdState(voiceId);
                        await setTtsVoice(voiceId);
                    }}
                    label="Voice"
                />
            )}
        </Section>
    );
}
