import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Redis } from '@upstash/redis';
import type { AdminUser } from '../src/types/wacana.ts';

export const SESSION_TTL_SECONDS = 86400; // 24 jam (86400 detik)
export const SESSION_KEY_PREFIX = 'session:';

export type UpstashErrorCode =
  | 'UPSTASH_NOT_CONFIGURED'
  | 'UPSTASH_WRITE_FAILED'
  | 'UPSTASH_READ_FAILED';

export class UpstashSessionError extends Error {
  code: UpstashErrorCode;
  statusCode: number;

  constructor(code: UpstashErrorCode, message: string, statusCode = 503) {
    super(message);
    this.name = 'UpstashSessionError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export interface UpstashConfig {
  url: string;
  token: string;
  provider: 'upstash-redis' | 'vercel-kv';
  storeKey: string;
}

export interface AdminSessionData {
  userId: string;
  role: string;
  email: string;
  name: string;
  createdAt: string;
}

interface LocalSessionRecord extends AdminSessionData {
  expiresAt: number;
}

function cleanEnvValue(raw: string | undefined): string {
  if (typeof raw !== 'string') return '';
  let val = raw.trim();
  if (
    (val.startsWith('"') && val.endsWith('"') && val.length >= 2) ||
    (val.startsWith("'") && val.endsWith("'") && val.length >= 2)
  ) {
    val = val.slice(1, -1).trim();
  }
  return val;
}

function isAllowedRedisUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:') return true;
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === '127.0.0.1' ||
        parsed.hostname === 'localhost' ||
        parsed.hostname === '::1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function findPrefixedUpstashPair(
  env: NodeJS.ProcessEnv
): { url: string; token: string; provider: 'upstash-redis' | 'vercel-kv' } | null {
  const keys = Object.keys(env).sort();
  for (const key of keys) {
    if (key.endsWith('_UPSTASH_REDIS_REST_URL')) {
      const prefix = key.slice(0, -'_UPSTASH_REDIS_REST_URL'.length);
      const url = cleanEnvValue(env[key]);
      const token = cleanEnvValue(env[`${prefix}_UPSTASH_REDIS_REST_TOKEN`]);
      if (url && token && isAllowedRedisUrl(url)) {
        return { url: url.replace(/\/+$/, ''), token, provider: 'upstash-redis' };
      }
    }
    if (key.endsWith('_KV_REST_API_URL')) {
      const prefix = key.slice(0, -'_KV_REST_API_URL'.length);
      const url = cleanEnvValue(env[key]);
      const token = cleanEnvValue(env[`${prefix}_KV_REST_API_TOKEN`]);
      if (url && token && isAllowedRedisUrl(url)) {
        return { url: url.replace(/\/+$/, ''), token, provider: 'vercel-kv' };
      }
    }
  }
  return null;
}

export function getUpstashConfig(env: NodeJS.ProcessEnv = process.env): UpstashConfig | null {
  const storeKey = cleanEnvValue(env.WACANA_KV_KEY) || 'wacana:store:v1';

  const upstashUrl = cleanEnvValue(env.UPSTASH_REDIS_REST_URL);
  const upstashToken = cleanEnvValue(env.UPSTASH_REDIS_REST_TOKEN);
  if (upstashUrl && upstashToken && isAllowedRedisUrl(upstashUrl)) {
    return {
      url: upstashUrl.replace(/\/+$/, ''),
      token: upstashToken,
      provider: 'upstash-redis',
      storeKey,
    };
  }

  const kvUrl = cleanEnvValue(env.KV_REST_API_URL);
  const kvToken = cleanEnvValue(env.KV_REST_API_TOKEN);
  if (kvUrl && kvToken && isAllowedRedisUrl(kvUrl)) {
    return {
      url: kvUrl.replace(/\/+$/, ''),
      token: kvToken,
      provider: 'vercel-kv',
      storeKey,
    };
  }

  const prefixed = findPrefixedUpstashPair(env);
  if (prefixed) {
    return {
      ...prefixed,
      storeKey,
    };
  }

  return null;
}

export function hasUpstashRedis(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(getUpstashConfig(env));
}

export function getRedisClient(env: NodeJS.ProcessEnv = process.env): Redis | null {
  const config = getUpstashConfig(env);
  if (!config) return null;
  return new Redis({
    url: config.url,
    token: config.token,
  });
}

function resolveLocalSessionsDir(): string {
  const preferredBase = process.env.WACANA_DATA_DIR
    ? path.resolve(process.env.WACANA_DATA_DIR)
    : process.env.VERCEL
      ? path.join(os.tmpdir(), 'wacana-data')
      : path.resolve(process.cwd(), 'data');
  const preferredDir = path.join(preferredBase, 'sessions');
  try {
    fs.mkdirSync(preferredDir, { recursive: true });
    return preferredDir;
  } catch {
    const tmpDir = path.join(os.tmpdir(), 'wacana-data', 'sessions');
    fs.mkdirSync(tmpDir, { recursive: true });
    return tmpDir;
  }
}

export function isValidSessionId(sessionId: string): boolean {
  return /^[a-f0-9]{32,128}$/.test(sessionId);
}

function resolveLocalSessionFilePath(sessionId: string, baseDir: string): string | null {
  if (!isValidSessionId(sessionId)) return null;
  const resolvedBase = path.resolve(baseDir);
  const targetPath = path.resolve(resolvedBase, `${sessionId}.json`);
  if (!targetPath.startsWith(resolvedBase + path.sep)) {
    return null;
  }
  return targetPath;
}

function parseSessionPayload(raw: unknown): AdminSessionData | null {
  let candidate: unknown = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    try {
      candidate = JSON.parse(trimmed);
    } catch {
      return null;
    }
  }
  if (!candidate || typeof candidate !== 'object') return null;
  const obj = candidate as Partial<AdminSessionData>;
  if (
    typeof obj.userId !== 'string' ||
    !obj.userId.trim() ||
    typeof obj.role !== 'string' ||
    !obj.role.trim()
  ) {
    return null;
  }
  return {
    userId: obj.userId,
    role: obj.role,
    email: typeof obj.email === 'string' ? obj.email : '',
    name: typeof obj.name === 'string' ? obj.name : 'Admin',
    createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : new Date().toISOString(),
  };
}

export async function createAdminSession(
  admin: AdminUser,
  ttlSeconds: number = SESSION_TTL_SECONDS
): Promise<{ sessionId: string; data: AdminSessionData; backend: 'upstash-redis' | 'local-file' }> {
  const sessionId = crypto.randomBytes(32).toString('hex');
  const data: AdminSessionData = {
    userId: admin.id,
    role: admin.role,
    email: admin.email,
    name: admin.name,
    createdAt: new Date().toISOString(),
  };

  const redis = getRedisClient();
  if (redis) {
    try {
      await redis.set(`${SESSION_KEY_PREFIX}${sessionId}`, data, { ex: ttlSeconds });
      return { sessionId, data, backend: 'upstash-redis' };
    } catch (err) {
      console.error('[wacana-upstash] Gagal menyimpan sesi ke Upstash Redis:', err);
      throw new UpstashSessionError(
        'UPSTASH_WRITE_FAILED',
        'Gagal menyimpan sesi ke Upstash Redis. Periksa UPSTASH_REDIS_REST_URL dan pastikan UPSTASH_REDIS_REST_TOKEN menggunakan Read-Write Token (bukan Read-Only Token).'
      );
    }
  }

  if (process.env.VERCEL) {
    throw new UpstashSessionError(
      'UPSTASH_NOT_CONFIGURED',
      'Upstash Redis belum terbaca di Environment Variables Vercel. Pastikan UPSTASH_REDIS_REST_URL dan UPSTASH_REDIS_REST_TOKEN aktif di Production & Preview, lalu lakukan Redeploy.'
    );
  }

  const sessionsDir = resolveLocalSessionsDir();
  const filePath = resolveLocalSessionFilePath(sessionId, sessionsDir);
  if (!filePath) {
    throw new Error('Gagal membuat path file sesi lokal.');
  }
  const record: LocalSessionRecord = {
    ...data,
    expiresAt: Date.now() + ttlSeconds * 1000,
  };
  fs.writeFileSync(filePath, JSON.stringify(record), 'utf8');
  return { sessionId, data, backend: 'local-file' };
}

export async function getAdminSession(sessionId: string): Promise<AdminSessionData | null> {
  if (!isValidSessionId(sessionId)) return null;

  const redis = getRedisClient();
  if (redis) {
    try {
      const raw = await redis.get<AdminSessionData | string>(`${SESSION_KEY_PREFIX}${sessionId}`);
      return parseSessionPayload(raw);
    } catch (err) {
      console.error('[wacana-upstash] Gagal membaca sesi dari Upstash Redis:', err);
      throw new UpstashSessionError(
        'UPSTASH_READ_FAILED',
        'Koneksi ke Upstash Redis gagal saat memverifikasi sesi. Coba muat ulang atau periksa token Upstash di Vercel.'
      );
    }
  }

  if (process.env.VERCEL) {
    return null;
  }

  const sessionsDir = resolveLocalSessionsDir();
  const filePath = resolveLocalSessionFilePath(sessionId, sessionsDir);
  if (!filePath || !fs.existsSync(filePath)) return null;

  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalSessionRecord>;
    if (typeof parsed.expiresAt !== 'number' || parsed.expiresAt <= Date.now()) {
      fs.unlinkSync(filePath);
      return null;
    }
    return parseSessionPayload(parsed);
  } catch {
    return null;
  }
}

export async function deleteAdminSession(sessionId: string): Promise<void> {
  if (!isValidSessionId(sessionId)) return;

  const redis = getRedisClient();
  if (redis) {
    try {
      await redis.del(`${SESSION_KEY_PREFIX}${sessionId}`);
    } catch (err) {
      console.error('[wacana-upstash] Gagal menghapus sesi di Upstash Redis:', err);
    }
    return;
  }

  if (process.env.VERCEL) {
    return;
  }

  const sessionsDir = resolveLocalSessionsDir();
  const filePath = resolveLocalSessionFilePath(sessionId, sessionsDir);
  if (filePath && fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch {
      // ignore missing file cleanup errors
    }
  }
}
