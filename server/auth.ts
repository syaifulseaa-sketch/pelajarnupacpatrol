import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import {
  getAdminSession,
  isValidSessionId,
  SESSION_TTL_SECONDS,
  UpstashSessionError,
  type AdminSessionData,
} from '../lib/upstash.ts';

export const SESSION_COOKIE_NAME = 'wacana_session';

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function verifyEnvPasscode(input: string, envPasscode: string): boolean {
  const a = Buffer.from(input, 'utf8');
  const b = Buffer.from(envPasscode, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function parseCookies(cookieHeader?: string): Record<string, string> {
  if (!cookieHeader || typeof cookieHeader !== 'string') return {};
  const result: Record<string, string> = {};
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const eqIdx = pair.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = pair.slice(0, eqIdx).trim();
    const rawValue = pair.slice(eqIdx + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(rawValue);
    } catch {
      result[key] = rawValue;
    }
  }
  return result;
}

export function extractSessionIdFromCookie(req: Request): string | null {
  const cookies = parseCookies(req.headers.cookie);
  const raw = (cookies[SESSION_COOKIE_NAME] || '').trim();
  if (!raw || !isValidSessionId(raw)) {
    return null;
  }
  return raw;
}

export function isHttpsRequest(req: Request): boolean {
  if (req.secure) return true;
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  if (forwardedProto === 'https') return true;
  const origin = String(req.headers.origin || '').trim().toLowerCase();
  return origin.startsWith('https://');
}

function isCrossSiteRequest(req: Request): boolean {
  const secFetchSite = String(req.headers['sec-fetch-site'] || '').trim().toLowerCase();
  if (secFetchSite === 'cross-site') return true;

  const forwardedHost = String(req.headers['x-forwarded-host'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const host = forwardedHost || String(req.headers.host || '').trim().toLowerCase();
  const origin = String(req.headers.origin || '').trim();
  if (host && origin) {
    try {
      return new URL(origin).host.toLowerCase() !== host;
    } catch {
      return false;
    }
  }
  return false;
}

function buildCookieString(
  req: Request,
  value: string,
  maxAgeSeconds: number,
  expired: boolean
): string {
  const https = isHttpsRequest(req);
  const crossSite = https && isCrossSiteRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(value)}`,
    'Path=/',
    `Max-Age=${maxAgeSeconds}`,
    ...(expired ? ['Expires=Thu, 01 Jan 1970 00:00:00 GMT'] : []),
    'HttpOnly',
    ...(https
      ? crossSite
        ? ['Secure', 'SameSite=None', 'Partitioned']
        : ['Secure', 'SameSite=Lax']
      : ['SameSite=Lax']),
  ];
  return parts.join('; ');
}

export function setSessionCookie(req: Request, res: Response, sessionId: string): void {
  res.setHeader('Set-Cookie', buildCookieString(req, sessionId, SESSION_TTL_SECONDS, false));
}

export function clearSessionCookie(req: Request, res: Response): void {
  res.setHeader('Set-Cookie', buildCookieString(req, '', 0, true));
}

export function isTrustedSameOriginOrCustomHeader(req: Request): boolean {
  const customHeader = String(req.headers['x-requested-with'] || '').trim();
  if (customHeader === 'WACANA-Admin') {
    return true;
  }

  const forwardedHost = String(req.headers['x-forwarded-host'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const host = forwardedHost || String(req.headers.host || '').trim().toLowerCase();
  if (!host) return false;

  const originHeader = String(req.headers.origin || '').trim();
  if (originHeader) {
    try {
      const originHost = new URL(originHeader).host.toLowerCase();
      return originHost === host;
    } catch {
      return false;
    }
  }

  const refererHeader = String(req.headers.referer || '').trim();
  if (refererHeader) {
    try {
      const refererHost = new URL(refererHeader).host.toLowerCase();
      return refererHost === host;
    } catch {
      return false;
    }
  }

  return false;
}

export interface AuthenticatedRequest extends Request {
  adminPayload?: AdminSessionData;
  sessionId?: string;
}

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function createRequireAdmin() {
  return async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    if (MUTATING_METHODS.has(req.method.toUpperCase()) && !isTrustedSameOriginOrCustomHeader(req)) {
      res.status(403).json({
        ok: false,
        code: 'CSRF_FORBIDDEN',
        error: 'Permintaan lintas domain tidak diizinkan.',
      });
      return;
    }

    const sessionId = extractSessionIdFromCookie(req);
    if (!sessionId) {
      res.status(401).json({
        ok: false,
        code: 'AUTH_REQUIRED',
        error: 'Sesi tidak valid, silakan login ulang.',
      });
      return;
    }

    try {
      const session = await getAdminSession(sessionId);
      if (!session) {
        clearSessionCookie(req, res);
        res.status(401).json({
          ok: false,
          code: 'SESSION_EXPIRED',
          error: 'Sesi tidak valid, silakan login ulang.',
        });
        return;
      }

      req.adminPayload = session;
      req.sessionId = sessionId;
      next();
    } catch (err) {
      if (err instanceof UpstashSessionError) {
        res.status(err.statusCode).json({
          ok: false,
          code: err.code,
          error: err.message,
        });
        return;
      }
      next(err);
    }
  };
}
