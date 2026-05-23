import * as SecureStore from 'expo-secure-store';
import type { Locale } from '@/constants/locales';
import { validateProviderId } from './validators';

export type ProviderId = 'openrouter' | 'openai' | 'zhipu' | 'minimax';

const API_KEY_NAMES: Record<ProviderId, string> = {
  openrouter: 'openrouter_api_key',
  openai: 'openai_api_key',
  zhipu: 'zhipu_api_key',
  minimax: 'minimax_api_key',
};

const BASE_URL_NAMES: Record<ProviderId, string> = {
  openrouter: 'openrouter_base_url',
  openai: 'openai_base_url',
  zhipu: 'zhipu_base_url',
  minimax: 'minimax_base_url',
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

export const ALL_PROVIDER_IDS: ProviderId[] = ['openrouter', 'openai', 'zhipu', 'minimax'];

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

export async function saveBaseURL(provider: ProviderId, url: string): Promise<void> {
  await SecureStore.setItemAsync(BASE_URL_NAMES[provider], url);
}

export async function getBaseURL(provider: ProviderId): Promise<string | null> {
  return await SecureStore.getItemAsync(BASE_URL_NAMES[provider]);
}

export async function deleteBaseURL(provider: ProviderId): Promise<void> {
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

const SKILL_LEVEL_KEY = 'skill_level';
export type SkillLevel = 'beginner' | 'intermediate' | 'advanced';

export async function getSkillLevel(): Promise<SkillLevel> {
  const raw = await SecureStore.getItemAsync(SKILL_LEVEL_KEY);
  return (raw as SkillLevel) || 'beginner';
}

export async function setSkillLevel(level: SkillLevel): Promise<void> {
  await SecureStore.setItemAsync(SKILL_LEVEL_KEY, level);
}

const CORRECT_ME_KEY = 'correct_me';

export async function getCorrectMe(): Promise<boolean> {
  const val = await SecureStore.getItemAsync(CORRECT_ME_KEY);
  return val !== 'false';
}

export async function setCorrectMe(enabled: boolean): Promise<void> {
  await SecureStore.setItemAsync(CORRECT_ME_KEY, enabled ? 'true' : 'false');
}

const FOCUS_KEY = 'focus';
export type Focus = 'vocabulary' | 'grammar' | 'speaking' | 'listening' | 'all';

export async function getFocus(): Promise<Focus> {
  const raw = await SecureStore.getItemAsync(FOCUS_KEY);
  return (raw as Focus) || 'all';
}

export async function setFocus(focus: Focus): Promise<void> {
  await SecureStore.setItemAsync(FOCUS_KEY, focus);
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
  skillLevel: SkillLevel;
  userPracticeFocus: Focus;
  correctionsEnabled: boolean;
}

export async function getPromptSettings(): Promise<PromptSettings> {
  const [username, nativeLocale, targetLocale, skillLevel, focus, correctMe] = await Promise.all([
    getUsername(),
    getNativeLanguage(),
    getTargetLanguage(),
    getSkillLevel(),
    getFocus(),
    getCorrectMe(),
  ]);

  return {
    username: username ?? undefined,
    nativeLanguage: nativeLocale?.name ?? 'English',
    targetLanguage: targetLocale?.name ?? 'English',
    skillLevel,
    userPracticeFocus: focus,
    correctionsEnabled: correctMe,
  };
}
