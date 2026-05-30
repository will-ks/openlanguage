import * as SecureStore from 'expo-secure-store';
import type { Locale } from '@/constants/locales';
import { validateProviderId } from './validators';

export type ProviderId =
  | 'openrouter'
  | 'openai'
  | 'zhipu'
  | 'minimax'
  | 'anthropic'
  | 'mistral'
  | 'deepseek'
  | 'openai-compatible'
  | 'groq'
  | 'moonshotai'
  | 'fireworks'
  | 'togetherai'
  | 'open-responses';

const API_KEY_NAMES: Record<ProviderId, string> = {
  openrouter: 'openrouter_api_key',
  openai: 'openai_api_key',
  zhipu: 'zhipu_api_key',
  minimax: 'minimax_api_key',
  anthropic: 'anthropic_api_key',
  mistral: 'mistral_api_key',
  deepseek: 'deepseek_api_key',
  'openai-compatible': 'openai_compatible_api_key',
  groq: 'groq_api_key',
  moonshotai: 'moonshotai_api_key',
  fireworks: 'fireworks_api_key',
  togetherai: 'togetherai_api_key',
  'open-responses': 'open_responses_api_key',
};

const BASE_URL_NAMES: Record<ProviderId, string> = {
  openrouter: 'openrouter_base_url',
  openai: 'openai_base_url',
  zhipu: 'zhipu_base_url',
  minimax: 'minimax_base_url',
  anthropic: 'anthropic_base_url',
  mistral: 'mistral_base_url',
  deepseek: 'deepseek_base_url',
  'openai-compatible': 'openai_compatible_base_url',
  groq: 'groq_base_url',
  moonshotai: 'moonshotai_base_url',
  fireworks: 'fireworks_base_url',
  togetherai: 'togetherai_base_url',
  'open-responses': 'open_responses_base_url',
};

const SELECTED_PROVIDER_KEY = 'selected_provider';

export async function saveApiKey(provider: ProviderId, key: string): Promise<void> {
  await SecureStore.setItemAsync(API_KEY_NAMES[provider], key);
}

export async function getApiKey(provider: ProviderId): Promise<string | null> {
  return await SecureStore.getItemAsync(API_KEY_NAMES[provider]);
}

export async function deleteApiKey(provider: ProviderId): Promise<void> {
  await SecureStore.deleteItemAsync(API_KEY_NAMES[provider]);
}

export async function hasApiKey(provider: ProviderId): Promise<boolean> {
  const key = await getApiKey(provider);
  return key !== null;
}

export async function setSelectedProvider(provider: ProviderId): Promise<void> {
  await SecureStore.setItemAsync(SELECTED_PROVIDER_KEY, provider);
}

export async function getSelectedProvider(): Promise<ProviderId> {
  const provider = await SecureStore.getItemAsync(SELECTED_PROVIDER_KEY);
  return validateProviderId(provider);
}

export const ALL_PROVIDER_IDS: ProviderId[] = [
  'openrouter',
  'openai',
  'zhipu',
  'minimax',
  'anthropic',
  'mistral',
  'deepseek',
  'openai-compatible',
  'groq',
  'moonshotai',
  'fireworks',
  'togetherai',
  'open-responses',
];

export async function hasAnyApiKey(): Promise<boolean> {
  for (const provider of ALL_PROVIDER_IDS) {
    const has = await hasApiKey(provider);
    if (has) {
      return true;
    }
  }
  return false;
}

const DEFAULT_MODEL_KEY = 'default_model_id';

export async function getDefaultModelId(): Promise<string | null> {
  return await SecureStore.getItemAsync(DEFAULT_MODEL_KEY);
}

export async function setDefaultModelId(id: string): Promise<void> {
  await SecureStore.setItemAsync(DEFAULT_MODEL_KEY, id);
}

export async function saveBaseUrl(provider: ProviderId, url: string): Promise<void> {
  await SecureStore.setItemAsync(BASE_URL_NAMES[provider], url);
}

export async function getBaseUrl(provider: ProviderId): Promise<string | null> {
  return await SecureStore.getItemAsync(BASE_URL_NAMES[provider]);
}

export async function deleteBaseUrl(provider: ProviderId): Promise<void> {
  await SecureStore.deleteItemAsync(BASE_URL_NAMES[provider]);
}

const TTS_ENABLED_KEY = 'tts_enabled';

export async function getTtsEnabled(): Promise<boolean> {
  const val = await SecureStore.getItemAsync(TTS_ENABLED_KEY);
  return val === 'true';
}

export async function setTtsEnabled(enabled: boolean): Promise<void> {
  await SecureStore.setItemAsync(TTS_ENABLED_KEY, enabled ? 'true' : 'false');
}

const TTS_VOICE_KEY = 'tts_voice';

export async function getTtsVoice(): Promise<string | null> {
  return await SecureStore.getItemAsync(TTS_VOICE_KEY);
}

export async function setTtsVoice(identifier: string): Promise<void> {
  await SecureStore.setItemAsync(TTS_VOICE_KEY, identifier);
}

const ONBOARDING_COMPLETED_KEY = 'onboarding_completed';

export async function getOnboardingCompleted(): Promise<boolean> {
  const val = await SecureStore.getItemAsync(ONBOARDING_COMPLETED_KEY);
  return val === 'true';
}

export async function setOnboardingCompleted(): Promise<void> {
  await SecureStore.setItemAsync(ONBOARDING_COMPLETED_KEY, 'true');
}

const CORRECT_ME_KEY = 'correct_me';

export async function getCorrectMe(): Promise<boolean> {
  const val = await SecureStore.getItemAsync(CORRECT_ME_KEY);
  return val !== 'false';
}

export async function setCorrectMe(enabled: boolean): Promise<void> {
  await SecureStore.setItemAsync(CORRECT_ME_KEY, enabled ? 'true' : 'false');
}

const USERNAME_KEY = 'username';

export async function getUsername(): Promise<string | null> {
  return await SecureStore.getItemAsync(USERNAME_KEY);
}

export async function setUsername(name: string): Promise<void> {
  await SecureStore.setItemAsync(USERNAME_KEY, name);
}

export async function deleteUsername(): Promise<void> {
  await SecureStore.deleteItemAsync(USERNAME_KEY);
}

const NATIVE_LANGUAGE_KEY = 'native_language';

export async function getNativeLanguage(): Promise<Locale | null> {
  const raw = await SecureStore.getItemAsync(NATIVE_LANGUAGE_KEY);
  return raw ? JSON.parse(raw) : null;
}

export async function setNativeLanguage(locale: Locale): Promise<void> {
  await SecureStore.setItemAsync(NATIVE_LANGUAGE_KEY, JSON.stringify(locale));
}

const TARGET_LANGUAGE_KEY = 'target_language';

export async function getTargetLanguage(): Promise<Locale | null> {
  const raw = await SecureStore.getItemAsync(TARGET_LANGUAGE_KEY);
  return raw ? JSON.parse(raw) : null;
}

export async function setTargetLanguage(locale: Locale): Promise<void> {
  await SecureStore.setItemAsync(TARGET_LANGUAGE_KEY, JSON.stringify(locale));
}

export interface PromptSettings {
  username: string | undefined;
  nativeLanguage: string;
  targetLanguage: string;
  correctionsEnabled: boolean;
}

export async function getPromptSettings(): Promise<PromptSettings> {
  const [username, nativeLocale, targetLocale, correctMe] = await Promise.all([
    getUsername(),
    getNativeLanguage(),
    getTargetLanguage(),
    getCorrectMe(),
  ]);

  return {
    username: username ?? undefined,
    nativeLanguage: nativeLocale?.name ?? 'English',
    targetLanguage: targetLocale?.name ?? 'English',
    correctionsEnabled: correctMe,
  };
}
