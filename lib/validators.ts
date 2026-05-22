import type { ProviderId } from './secure-storage';
import { ALL_PROVIDER_IDS } from './secure-storage';

/**
 * Validates that a value is a known ProviderId.
 * Returns 'openrouter' as default if the value is null or not a valid provider.
 */
export function validateProviderId(value: string | null): ProviderId {
  if (value && ALL_PROVIDER_IDS.includes(value as ProviderId)) {
    return value as ProviderId;
  }
  return 'openrouter';
}

/**
 * Safely parses JSON with type guard validation.
 * Returns fallback if parsing fails or type guard rejects the result.
 */
export function safeJsonParse<T>(json: string, guard: (v: unknown) => v is T, fallback: T): T {
  try {
    const parsed: unknown = JSON.parse(json);
    return guard(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Safely converts a value to a number.
 * Returns null if the result is NaN or not finite.
 */
export function safeNumberParse(value: unknown): number | null {
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return null;
  }
  return num;
}
