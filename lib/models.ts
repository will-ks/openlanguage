import { fetch as expoFetch } from 'expo/fetch';
import type { SQLiteDatabase } from 'expo-sqlite';
import { getCachedModelById, getCachedModels, replaceCachedModels } from '@/db/queries';
import type { ProviderId } from './secure-storage';
import { validateProviderId } from './validators';

export interface ModelOption {
  id: string;
  name: string;
  provider: string;
  providerId: ProviderId;
}

const PROVIDER_DEFAULTS: Record<
  ProviderId,
  { baseUrl: string; modelsPath: string; authHeader: 'Authorization' | 'x-api-key' }
> = {
  openrouter: {
    baseUrl: 'https://openrouter.ai/api/v1',
    modelsPath: '/models',
    authHeader: 'Authorization',
  },
  openai: {
    baseUrl: 'https://api.openai.com/v1',
    modelsPath: '/models',
    authHeader: 'Authorization',
  },
  zhipu: {
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    modelsPath: '/models',
    authHeader: 'Authorization',
  },
  minimax: {
    baseUrl: 'https://api.minimax.io/v1',
    modelsPath: '/models',
    authHeader: 'Authorization',
  },
  anthropic: {
    baseUrl: 'https://api.anthropic.com/v1',
    modelsPath: '/models',
    authHeader: 'x-api-key',
  },
  mistral: {
    baseUrl: 'https://api.mistral.ai/v1',
    modelsPath: '/models',
    authHeader: 'Authorization',
  },
  deepseek: {
    baseUrl: 'https://api.deepseek.com',
    modelsPath: '/models',
    authHeader: 'Authorization',
  },
  'openai-compatible': {
    baseUrl: '',
    modelsPath: '/models',
    authHeader: 'Authorization',
  },
  groq: {
    baseUrl: 'https://api.groq.com/openai/v1',
    modelsPath: '/models',
    authHeader: 'Authorization',
  },
  moonshotai: {
    baseUrl: 'https://api.moonshot.ai/v1',
    modelsPath: '/models',
    authHeader: 'Authorization',
  },
  fireworks: {
    baseUrl: 'https://api.fireworks.ai/inference/v1',
    modelsPath: '/models',
    authHeader: 'Authorization',
  },
  togetherai: {
    baseUrl: 'https://api.together.xyz/v1',
    modelsPath: '/models',
    authHeader: 'Authorization',
  },
  'open-responses': {
    baseUrl: '',
    modelsPath: '/models',
    authHeader: 'Authorization',
  },
};

export function requiresBaseUrl(providerId: ProviderId): boolean {
  return !PROVIDER_DEFAULTS[providerId].baseUrl;
}

export const BASE_URL_HINT = 'Enter the address before /models, e.g. https://api.example.com/v1.';

interface RawModelResponse {
  id: string;
  name?: string;
  // biome-ignore lint/style/useNamingConvention: external API field
  owned_by?: string;
}

interface ModelsListResponse {
  data?: RawModelResponse[];
}

async function fetchModelsFromApi(
  providerId: ProviderId,
  apiKey: string,
  customBaseUrl?: string,
): Promise<ModelOption[]> {
  const config = PROVIDER_DEFAULTS[providerId];
  const base = customBaseUrl?.trim() || config.baseUrl;
  if (!base) {
    throw new Error(BASE_URL_HINT);
  }
  const url = `${base.replace(/\/+$/, '')}${config.modelsPath}`;
  const response = await expoFetch(url, {
    method: 'GET',
    headers: {
      [config.authHeader]: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Failed to fetch models from ${providerId}: ${response.status} ${body}`);
  }

  const json = (await response.json()) as ModelsListResponse;

  if (!(json.data && Array.isArray(json.data))) {
    throw new Error(`Unexpected response format from ${providerId} models API`);
  }

  return json.data.map((model) => ({
    id: model.id,
    name: model.name ?? model.id,
    provider: model.owned_by ?? providerId,
    providerId,
  }));
}

export async function fetchAndCacheModels(
  db: SQLiteDatabase,
  providerId: ProviderId,
  apiKey: string,
  customBaseUrl?: string,
): Promise<ModelOption[]> {
  const models = await fetchModelsFromApi(providerId, apiKey, customBaseUrl);

  await replaceCachedModels(
    db,
    providerId,
    models.map((m) => ({
      id: m.id,
      name: m.name,
      provider: m.provider,
      // biome-ignore lint/style/useNamingConvention: DB column name
      provider_id: m.providerId,
    })),
  );

  return models;
}

export async function getAllModels(db: SQLiteDatabase): Promise<ModelOption[]> {
  const rows = await getCachedModels(db);
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    provider: row.provider,
    providerId: validateProviderId(row.provider_id),
  }));
}

export async function getModelById(
  db: SQLiteDatabase,
  id: string,
): Promise<ModelOption | undefined> {
  const row = await getCachedModelById(db, id);
  if (!row) {
    return;
  }
  return {
    id: row.id,
    name: row.name,
    provider: row.provider,
    providerId: validateProviderId(row.provider_id),
  };
}
