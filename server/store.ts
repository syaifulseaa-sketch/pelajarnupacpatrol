import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type {
  AdminUser,
  AdminVaultEntry,
  AgendaItem,
  AnalyticsState,
  AspirasiItem,
  AuditLogEntry,
  EditorialBlock,
  KnowledgeRepository,
  Leader,
  MotivationSettings,
  Publication,
  SiteSettings,
  StorageModeInfo,
  TickerItem,
} from '../src/types/wacana.ts';
import { createDefaultAnalyticsState } from '../src/lib/analytics-utils.ts';
import { createDefaultMotivationSettings } from '../src/lib/motivation-engine.ts';
import {
  getRedisClient,
  getUpstashConfig,
  hasUpstashRedis,
  type UpstashConfig,
} from '../lib/upstash.ts';
import {
  DEFAULT_AGENDAS,
  DEFAULT_ASPIRASI,
  DEFAULT_BLOCKS,
  DEFAULT_LEADERS,
  DEFAULT_PUBLICATIONS,
  DEFAULT_REPOSITORIES,
  DEFAULT_SETTINGS,
  DEFAULT_TICKER,
} from './seed.ts';

export interface AdminAuthRecord {
  id: string;
  name: string;
  email: string;
  role: string;
  passwordHash: string | null;
  tokenVersion: number;
  passwordUpdatedAt: string | null;
}

export interface WacanaStoreData {
  appliedMigrations?: string[];
  adminAuth: AdminAuthRecord;
  settings: SiteSettings;
  blocks: Record<string, EditorialBlock>;
  publications: Publication[];
  agendas: AgendaItem[];
  leaders: Leader[];
  ticker: TickerItem[];
  repositories: KnowledgeRepository[];
  aspirasi: AspirasiItem[];
  auditLogs: AuditLogEntry[];
  analytics: AnalyticsState;
  vault: AdminVaultEntry[];
  motivationSettings: MotivationSettings;
}

export function getRemoteKvConfig(env: NodeJS.ProcessEnv = process.env): UpstashConfig | null {
  return getUpstashConfig(env);
}

export function hasRemoteKv(env: NodeJS.ProcessEnv = process.env): boolean {
  return hasUpstashRedis(env);
}

export function isEphemeralServerless(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(env.VERCEL && !hasUpstashRedis(env));
}

export function getStorageInfo(env: NodeJS.ProcessEnv = process.env): StorageModeInfo {
  const kv = getUpstashConfig(env);
  if (kv) {
    return {
      mode: 'kv',
      persistent: true,
      provider: kv.provider,
    };
  }
  if (env.VERCEL) {
    return {
      mode: 'ephemeral',
      persistent: false,
      provider: 'memory-tmp',
    };
  }
  return {
    mode: 'disk',
    persistent: true,
    provider: 'filesystem',
  };
}

export function resolveDataDir(): string {
  if (process.env.WACANA_DATA_DIR) {
    return path.resolve(process.env.WACANA_DATA_DIR);
  }
  if (process.env.VERCEL) {
    return path.join(os.tmpdir(), 'wacana-data');
  }
  return path.resolve(process.cwd(), 'data');
}

function resolveStorePaths() {
  const dataDir = resolveDataDir();
  const bundledStorePath = process.env.WACANA_BUNDLED_STORE_PATH
    ? path.resolve(process.env.WACANA_BUNDLED_STORE_PATH)
    : path.resolve(process.cwd(), 'data', 'wacana-store.json');
  return {
    dataDir,
    storePath: path.join(dataDir, 'wacana-store.json'),
    bundledStorePath,
  };
}

function createInitialStore(): WacanaStoreData {
  return {
    appliedMigrations: ['bidang-komunikasi-v1', 'all-7-bidang-v2'],
    adminAuth: {
      id: 'admin-ketum-1',
      name: 'Ahmad Fauzan Ramadhan',
      email: 'ketum@wacana-patrol.id',
      role: 'PRIMARY_OWNER',
      passwordHash: null,
      tokenVersion: 1,
      passwordUpdatedAt: null,
    },
    settings: DEFAULT_SETTINGS,
    blocks: DEFAULT_BLOCKS,
    publications: DEFAULT_PUBLICATIONS,
    agendas: DEFAULT_AGENDAS,
    leaders: DEFAULT_LEADERS,
    ticker: DEFAULT_TICKER,
    repositories: DEFAULT_REPOSITORIES,
    aspirasi: DEFAULT_ASPIRASI,
    auditLogs: [
      {
        id: 'aud-init-1',
        actor: 'Sistem WACANA',
        action: 'SYSTEM_INIT',
        target: 'Keamanan Akun',
        detail: 'Kredensial bawaan lama dinonaktifkan; aktivasi kata sandi baru siap dilakukan.',
        createdAt: new Date().toISOString(),
      },
    ],
    analytics: createDefaultAnalyticsState(),
    vault: [],
    motivationSettings: createDefaultMotivationSettings(),
  };
}

let requestStoreCache: WacanaStoreData | null = null;
let kvHydratedOnce = false;

export function resetStoreCacheForTesting(): void {
  requestStoreCache = null;
  kvHydratedOnce = false;
}

function applyMigrations(store: WacanaStoreData): boolean {
  let changed = false;
  const applied = new Set(store.appliedMigrations || []);

  if (!applied.has('bidang-komunikasi-v1')) {
    const existingPubIds = new Set(store.publications.map((p) => p.id));
    for (const seedPub of DEFAULT_PUBLICATIONS) {
      if (seedPub.category === 'Komunikasi' && !existingPubIds.has(seedPub.id)) {
        store.publications.push(seedPub);
      }
    }

    const existingLeaderIds = new Set(store.leaders.map((l) => l.id));
    for (const seedLeader of DEFAULT_LEADERS) {
      if (seedLeader.id === 'ld-7' && !existingLeaderIds.has(seedLeader.id)) {
        store.leaders.push(seedLeader);
      }
    }

    const existingTickerIds = new Set(store.ticker.map((t) => t.id));
    for (const seedTicker of DEFAULT_TICKER) {
      if (seedTicker.id === 'tk-7' && !existingTickerIds.has(seedTicker.id)) {
        store.ticker.push(seedTicker);
      }
    }

    const repo3 = store.repositories.find((r) => r.id === 'repo-3');
    const seedRepo3 = DEFAULT_REPOSITORIES.find((r) => r.id === 'repo-3');
    if (repo3 && seedRepo3) {
      const existingEntryIds = new Set(repo3.entries.map((e) => e.id));
      for (const seedEntry of seedRepo3.entries) {
        if (!existingEntryIds.has(seedEntry.id)) {
          repo3.entries.push(seedEntry);
          repo3.totalEntries = seedRepo3.totalEntries;
          repo3.updatedLabel = seedRepo3.updatedLabel;
        }
      }
    }

    applied.add('bidang-komunikasi-v1');
    store.appliedMigrations = Array.from(applied);
    changed = true;
  }

  if (!applied.has('all-7-bidang-v2')) {
    const existingPubIds = new Set(store.publications.map((p) => p.id));
    for (const seedPub of DEFAULT_PUBLICATIONS) {
      if (seedPub.id === 'pub-9' && !existingPubIds.has(seedPub.id)) {
        store.publications.push(seedPub);
      }
    }

    const existingAgendaIds = new Set(store.agendas.map((a) => a.id));
    for (const seedAgenda of DEFAULT_AGENDAS) {
      if (seedAgenda.id === 'ag-5' && !existingAgendaIds.has(seedAgenda.id)) {
        store.agendas.push(seedAgenda);
      }
    }

    const repo3 = store.repositories.find((r) => r.id === 'repo-3');
    const seedRepo3 = DEFAULT_REPOSITORIES.find((r) => r.id === 'repo-3');
    if (repo3 && seedRepo3) {
      const existingEntryIds = new Set(repo3.entries.map((e) => e.id));
      for (const seedEntry of seedRepo3.entries) {
        if (!existingEntryIds.has(seedEntry.id)) {
          repo3.entries.push(seedEntry);
          repo3.totalEntries = seedRepo3.totalEntries;
          repo3.updatedLabel = seedRepo3.updatedLabel;
        }
      }
    }

    applied.add('all-7-bidang-v2');
    store.appliedMigrations = Array.from(applied);
    changed = true;
  }

  return changed;
}

function hydrateParsedStore(parsed: Partial<WacanaStoreData>): WacanaStoreData {
  const initial = createInitialStore();
  const rawAuth: Partial<AdminAuthRecord> =
    parsed.adminAuth && typeof parsed.adminAuth === 'object' ? parsed.adminAuth : {};
  const rawAnalytics =
    parsed.analytics && typeof parsed.analytics === 'object' ? parsed.analytics : null;

  return {
    ...initial,
    ...parsed,
    appliedMigrations: Array.isArray(parsed.appliedMigrations) ? parsed.appliedMigrations : [],
    adminAuth: {
      id: typeof rawAuth.id === 'string' && rawAuth.id.trim() ? rawAuth.id : initial.adminAuth.id,
      name:
        typeof rawAuth.name === 'string' && rawAuth.name.trim()
          ? rawAuth.name
          : initial.adminAuth.name,
      email:
        typeof rawAuth.email === 'string' && rawAuth.email.trim()
          ? rawAuth.email
          : initial.adminAuth.email,
      role:
        typeof rawAuth.role === 'string' && rawAuth.role.trim()
          ? rawAuth.role
          : initial.adminAuth.role,
      passwordHash: typeof rawAuth.passwordHash === 'string' ? rawAuth.passwordHash : null,
      tokenVersion:
        typeof rawAuth.tokenVersion === 'number' && Number.isFinite(rawAuth.tokenVersion)
          ? rawAuth.tokenVersion
          : initial.adminAuth.tokenVersion,
      passwordUpdatedAt:
        typeof rawAuth.passwordUpdatedAt === 'string' ? rawAuth.passwordUpdatedAt : null,
    },
    settings:
      parsed.settings && typeof parsed.settings === 'object'
        ? { ...initial.settings, ...parsed.settings }
        : initial.settings,
    blocks:
      parsed.blocks && typeof parsed.blocks === 'object'
        ? { ...initial.blocks, ...parsed.blocks }
        : initial.blocks,
    publications: Array.isArray(parsed.publications) ? parsed.publications : initial.publications,
    agendas: Array.isArray(parsed.agendas) ? parsed.agendas : initial.agendas,
    leaders: Array.isArray(parsed.leaders) ? parsed.leaders : initial.leaders,
    ticker: Array.isArray(parsed.ticker) ? parsed.ticker : initial.ticker,
    repositories: Array.isArray(parsed.repositories) ? parsed.repositories : initial.repositories,
    aspirasi: Array.isArray(parsed.aspirasi) ? parsed.aspirasi : initial.aspirasi,
    auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : initial.auditLogs,
    analytics: rawAnalytics
      ? {
          ...initial.analytics,
          ...rawAnalytics,
          totalUniqueVisitors:
            typeof rawAnalytics.totalUniqueVisitors === 'number' &&
            Number.isFinite(rawAnalytics.totalUniqueVisitors)
              ? rawAnalytics.totalUniqueVisitors
              : initial.analytics.totalUniqueVisitors,
          totalPageViews:
            typeof rawAnalytics.totalPageViews === 'number' &&
            Number.isFinite(rawAnalytics.totalPageViews)
              ? rawAnalytics.totalPageViews
              : initial.analytics.totalPageViews,
          visitorHashes: Array.isArray(rawAnalytics.visitorHashes)
            ? rawAnalytics.visitorHashes
            : initial.analytics.visitorHashes,
          articleReads:
            rawAnalytics.articleReads && typeof rawAnalytics.articleReads === 'object'
              ? rawAnalytics.articleReads
              : initial.analytics.articleReads,
          dailyStats:
            rawAnalytics.dailyStats && typeof rawAnalytics.dailyStats === 'object'
              ? rawAnalytics.dailyStats
              : initial.analytics.dailyStats,
          lastEventAt:
            typeof rawAnalytics.lastEventAt === 'string'
              ? rawAnalytics.lastEventAt
              : initial.analytics.lastEventAt,
        }
      : initial.analytics,
    vault: Array.isArray(parsed.vault) ? parsed.vault : initial.vault,
    motivationSettings:
      parsed.motivationSettings && typeof parsed.motivationSettings === 'object'
        ? {
            ...initial.motivationSettings,
            ...parsed.motivationSettings,
            customByCategory: {
              ...(parsed.motivationSettings.customByCategory || {}),
            },
          }
        : initial.motivationSettings,
  };
}

export function getStore(): WacanaStoreData {
  if (requestStoreCache) return requestStoreCache;

  const { dataDir, storePath, bundledStorePath } = resolveStorePaths();
  try {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
  } catch {
    // fallback safely if directory cannot be created
  }

  const candidatePath = fs.existsSync(storePath)
    ? storePath
    : process.env.VERCEL && fs.existsSync(bundledStorePath)
      ? bundledStorePath
      : null;

  if (candidatePath) {
    try {
      const raw = fs.readFileSync(candidatePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<WacanaStoreData>;
      requestStoreCache = hydrateParsedStore(parsed);
      const migrated = applyMigrations(requestStoreCache);
      if (migrated || candidatePath !== storePath) {
        saveStore(requestStoreCache);
      }
      return requestStoreCache;
    } catch {
      requestStoreCache = createInitialStore();
      saveStore(requestStoreCache);
      return requestStoreCache;
    }
  }

  requestStoreCache = createInitialStore();
  saveStore(requestStoreCache);
  return requestStoreCache;
}

export async function ensureStoreLoaded(
  options: { forceRefresh?: boolean } = {}
): Promise<WacanaStoreData> {
  const config = getUpstashConfig();
  const redis = getRedisClient();
  if (!config || !redis) {
    return getStore();
  }

  if (kvHydratedOnce && !options.forceRefresh && requestStoreCache) {
    return requestStoreCache;
  }

  try {
    const raw = await redis.get<Partial<WacanaStoreData> | string>(config.storeKey);
    const parsed =
      typeof raw === 'string'
        ? raw.trim()
          ? (JSON.parse(raw) as Partial<WacanaStoreData>)
          : null
        : raw && typeof raw === 'object'
          ? raw
          : null;

    if (parsed) {
      const hydrated = hydrateParsedStore(parsed);
      const migrated = applyMigrations(hydrated);
      requestStoreCache = hydrated;
      kvHydratedOnce = true;
      if (migrated) {
        await saveStoreAsync(requestStoreCache);
      }
      return requestStoreCache;
    }

    // First-time seed into Upstash Redis
    const initial = getStore();
    requestStoreCache = initial;
    kvHydratedOnce = true;
    await saveStoreAsync(initial);
    return initial;
  } catch (err) {
    console.error('[wacana-store] Upstash Redis load error, falling back to local cache:', err);
    return getStore();
  }
}

export function saveStore(store: WacanaStoreData): void {
  requestStoreCache = store;
  const { dataDir, storePath } = resolveStorePaths();
  try {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    fs.writeFileSync(storePath, JSON.stringify(store, null, 2), 'utf8');
  } catch {
    // keep active in memory if filesystem is read-only
  }
}

export async function saveStoreAsync(store: WacanaStoreData): Promise<void> {
  saveStore(store);
  const config = getUpstashConfig();
  const redis = getRedisClient();
  if (!config || !redis) return;
  try {
    await redis.set(config.storeKey, store);
    kvHydratedOnce = true;
  } catch (err) {
    console.error('[wacana-store] Upstash Redis save error:', err);
  }
}

const MAX_KV_UPLOAD_BYTES = 2_500_000;

export async function saveUploadedImageAsync(
  fileId: string,
  uploadsDir: string,
  mime: string,
  bytes: Uint8Array
): Promise<boolean> {
  const resolvedBase = path.resolve(uploadsDir);
  const resolvedPath = path.resolve(resolvedBase, fileId);
  if (!resolvedPath.startsWith(resolvedBase + path.sep)) {
    return false;
  }

  let wroteDisk = false;
  try {
    fs.mkdirSync(resolvedBase, { recursive: true });
    fs.writeFileSync(resolvedPath, bytes);
    wroteDisk = true;
  } catch {
    wroteDisk = false;
  }

  const config = getUpstashConfig();
  const redis = getRedisClient();
  let wroteRedis = false;
  if (config && redis && bytes.length <= MAX_KV_UPLOAD_BYTES) {
    try {
      await redis.set(`${config.storeKey}:upload:${fileId}`, {
        mime,
        data: Buffer.from(bytes).toString('base64'),
      });
      wroteRedis = true;
    } catch (err) {
      console.error('[wacana-store] Upstash Redis image upload error:', err);
    }
  }

  return wroteDisk || wroteRedis;
}

export async function getUploadedImageAsync(
  fileId: string
): Promise<{ mime: string; bytes: Buffer } | null> {
  const config = getUpstashConfig();
  const redis = getRedisClient();
  if (!config || !redis) return null;
  if (!/^[a-zA-Z0-9._-]+$/.test(fileId)) return null;
  try {
    const raw = await redis.get<{ mime?: string; data?: string } | string>(
      `${config.storeKey}:upload:${fileId}`
    );
    const parsed =
      typeof raw === 'string'
        ? raw.trim()
          ? (JSON.parse(raw) as { mime?: string; data?: string })
          : null
        : raw && typeof raw === 'object'
          ? raw
          : null;
    if (!parsed || typeof parsed.mime !== 'string' || typeof parsed.data !== 'string') {
      return null;
    }
    return {
      mime: parsed.mime,
      bytes: Buffer.from(parsed.data, 'base64'),
    };
  } catch {
    return null;
  }
}

export function appendAudit(
  store: WacanaStoreData,
  actor: string,
  action: string,
  target: string,
  detail: string
): void {
  const entry: AuditLogEntry = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    actor,
    action,
    target,
    detail,
    createdAt: new Date().toISOString(),
  };
  const prevLogs = Array.isArray(store.auditLogs) ? store.auditLogs : [];
  store.auditLogs = [entry, ...prevLogs].slice(0, 200);
}

export function toPublicAdmin(record: AdminAuthRecord): AdminUser {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    role: record.role,
  };
}
