import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';
import type { Locale } from '@/constants/locales';
import type { ModelOption } from '@/lib/models';
import {
  getBaseUrl,
  getDefaultModelId,
  getNativeLanguage,
  getSelectedProvider,
  getTargetLanguage,
  getTtsVoice,
} from '@/lib/secure-storage';

interface OnboardingContextValue {
  provider: string;
  setProvider: (v: string) => void;
  apiKey: string;
  setApiKey: (v: string) => void;
  baseUrl: string;
  setBaseUrl: (v: string) => void;
  models: ModelOption[];
  setModels: (v: ModelOption[]) => void;
  defaultModelId: string;
  setDefaultModelId: (v: string) => void;
  isLoading: boolean;
  setIsLoading: (v: boolean) => void;
  error: string | null;
  setError: (v: string | null) => void;
  nativeLanguage: Locale;
  setNativeLanguage: (v: Locale) => void;
  targetLanguage: Locale;
  setTargetLanguage: (v: Locale) => void;
  ttsVoice: string;
  setTtsVoice: (v: string) => void;
}

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [provider, setProvider] = useState<string>('openrouter');
  const [apiKey, setApiKey] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [models, setModels] = useState<ModelOption[]>([]);
  const [defaultModelId, setDefaultModelId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nativeLanguage, setNativeLanguage] = useState<Locale>({
    code: 'en-US',
    name: 'English (United States)',
    flag: '🇺🇸',
  });
  const [targetLanguage, setTargetLanguage] = useState<Locale>({
    code: 'es-ES',
    name: 'Spanish (Spain)',
    flag: '🇪🇸',
  });
  const [ttsVoice, setTtsVoice] = useState('');

  useEffect(() => {
    async function loadDefaults() {
      const [storedProvider, storedModelId, storedNative, storedTarget, storedVoice] =
        await Promise.all([
          getSelectedProvider(),
          getDefaultModelId(),
          getNativeLanguage(),
          getTargetLanguage(),
          getTtsVoice(),
        ]);
      const storedBaseUrl = await getBaseUrl(storedProvider).catch(() => null);
      setProvider(storedProvider);
      if (storedBaseUrl) {
        setBaseUrl(storedBaseUrl);
      }
      if (storedModelId) {
        setDefaultModelId(storedModelId);
      }
      if (storedNative) {
        setNativeLanguage(storedNative);
      }
      if (storedTarget) {
        setTargetLanguage(storedTarget);
      }
      if (storedVoice) {
        setTtsVoice(storedVoice);
      }
    }
    void loadDefaults();
  }, []);

  return (
    <OnboardingContext.Provider
      value={{
        provider,
        setProvider: (next) => {
          if (next !== provider) {
            setBaseUrl('');
            setApiKey('');
            setError(null);
            setProvider(next);
          }
        },
        apiKey,
        setApiKey,
        baseUrl,
        setBaseUrl,
        models,
        setModels,
        defaultModelId,
        setDefaultModelId,
        isLoading,
        setIsLoading,
        error,
        setError,
        nativeLanguage,
        setNativeLanguage,
        targetLanguage,
        setTargetLanguage,
        ttsVoice,
        setTtsVoice,
      }}
    >
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding(): OnboardingContextValue {
  const ctx = useContext(OnboardingContext);
  if (!ctx) {
    throw new Error('useOnboarding must be used within OnboardingProvider');
  }
  return ctx;
}
