import { type ReactNode, createContext, useContext, useState } from 'react';
import type { ModelOption } from '@/lib/models';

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

  return (
    <OnboardingContext.Provider
      value={{
        provider,
        setProvider,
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
