import type { WacanaBundle } from '../types/wacana.ts';

export const OFFLINE_BUNDLE_STORAGE_KEY = 'wacana_offline_bundle_v1';
export const OFFLINE_READ_IDS_STORAGE_KEY = 'wacana_offline_read_ids_v1';

export interface StoredOfflineBundle {
  savedAt: string;
  bundle: WacanaBundle;
}

const PUBLIC_CACHEABLE_API_PREFIXES = ['/api/public/', '/api/content/global-search'];
const PRIVATE_API_PREFIXES = ['/api/vault', '/api/dashboard', '/api/analytics', '/api/auth', '/api/aspirasi'];

export function shouldCacheApiPath(pathname: string): boolean {
  const normalized = (pathname || '').split('?')[0].trim();
  if (!normalized.startsWith('/api/')) return false;
  if (PRIVATE_API_PREFIXES.some((prefix) => normalized.startsWith(prefix))) {
    return false;
  }
  return PUBLIC_CACHEABLE_API_PREFIXES.some((prefix) => normalized.startsWith(prefix));
}

export function isValidOfflineBundle(value: unknown): value is WacanaBundle {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<WacanaBundle>;
  return (
    Boolean(candidate.settings && typeof candidate.settings === 'object') &&
    Boolean(candidate.blocks && typeof candidate.blocks === 'object') &&
    Array.isArray(candidate.publications) &&
    Array.isArray(candidate.agendas) &&
    Array.isArray(candidate.leaders) &&
    Array.isArray(candidate.ticker) &&
    Array.isArray(candidate.repositories)
  );
}

export function serializeOfflineBundle(
  bundle: WacanaBundle,
  savedAt: string = new Date().toISOString()
): string {
  const sanitizedBundle: WacanaBundle = {
    settings: bundle.settings,
    blocks: bundle.blocks,
    publications: bundle.publications,
    agendas: bundle.agendas,
    leaders: bundle.leaders,
    ticker: bundle.ticker,
    repositories: bundle.repositories,
    ...(bundle.motivationSettings ? { motivationSettings: bundle.motivationSettings } : {}),
  };
  return JSON.stringify({
    savedAt,
    bundle: sanitizedBundle,
  } satisfies StoredOfflineBundle);
}

export function parseOfflineBundle(raw: string | null): StoredOfflineBundle | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredOfflineBundle>;
    if (!parsed || typeof parsed.savedAt !== 'string' || !isValidOfflineBundle(parsed.bundle)) {
      return null;
    }
    return {
      savedAt: parsed.savedAt,
      bundle: parsed.bundle,
    };
  } catch {
    return null;
  }
}

export function saveOfflineBundle(
  bundle: WacanaBundle,
  storage: Pick<Storage, 'setItem'> | undefined =
    typeof window !== 'undefined' ? window.localStorage : undefined
): boolean {
  if (!storage || !isValidOfflineBundle(bundle)) return false;
  try {
    storage.setItem(OFFLINE_BUNDLE_STORAGE_KEY, serializeOfflineBundle(bundle));
    return true;
  } catch {
    return false;
  }
}

export function loadOfflineBundle(
  storage: Pick<Storage, 'getItem'> | undefined =
    typeof window !== 'undefined' ? window.localStorage : undefined
): StoredOfflineBundle | null {
  if (!storage) return null;
  try {
    return parseOfflineBundle(storage.getItem(OFFLINE_BUNDLE_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function recordOfflineArticleId(
  articleId: string,
  storage: Pick<Storage, 'getItem' | 'setItem'> | undefined =
    typeof window !== 'undefined' ? window.localStorage : undefined
): string[] {
  const cleanId = (articleId || '').trim();
  if (!storage || !cleanId) return [];
  try {
    const existingRaw = storage.getItem(OFFLINE_READ_IDS_STORAGE_KEY);
    const existing = existingRaw ? (JSON.parse(existingRaw) as unknown) : [];
    const list = Array.isArray(existing)
      ? existing.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      : [];
    const next = [cleanId, ...list.filter((id) => id !== cleanId)].slice(0, 100);
    storage.setItem(OFFLINE_READ_IDS_STORAGE_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}
