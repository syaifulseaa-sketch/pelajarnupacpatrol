import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { createApiApp } from './app.ts';
import {
  extractSessionIdFromCookie,
  parseCookies,
  SESSION_COOKIE_NAME,
} from './auth.ts';
import { resetStoreCacheForTesting } from './store.ts';
import {
  getUpstashConfig,
  SESSION_KEY_PREFIX,
  SESSION_TTL_SECONDS,
} from '../lib/upstash.ts';

interface MockUpstashEntry {
  value: unknown;
  exSeconds?: number;
}

interface MockUpstashServer {
  baseUrl: string;
  token: string;
  data: Map<string, MockUpstashEntry>;
  commands: Array<unknown[]>;
  close: () => Promise<void>;
}

async function startMockUpstashServer(): Promise<MockUpstashServer> {
  const data = new Map<string, MockUpstashEntry>();
  const commands: Array<unknown[]> = [];
  const token = 'test-upstash-rest-token';

  const executeSingleCommand = (cmd: unknown[]): unknown => {
    commands.push(cmd);
    const op = String(cmd[0] || '').toUpperCase();
    const key = String(cmd[1] || '');

    if (op === 'GET') {
      return data.has(key) ? data.get(key)!.value : null;
    }

    if (op === 'SET') {
      const rawVal = cmd[2];
      let exSeconds: number | undefined;
      for (let i = 3; i < cmd.length; i += 1) {
        if (String(cmd[i]).toUpperCase() === 'EX' && typeof cmd[i + 1] === 'number') {
          exSeconds = cmd[i + 1] as number;
        }
      }
      data.set(key, { value: rawVal, exSeconds });
      return 'OK';
    }

    if (op === 'DEL') {
      let deleted = 0;
      for (let i = 1; i < cmd.length; i += 1) {
        if (data.delete(String(cmd[i]))) deleted += 1;
      }
      return deleted;
    }

    return null;
  };

  const server = http.createServer((req, res) => {
    const auth = req.headers.authorization;
    if (auth !== `Bearer ${token}`) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Unauthorized' }));
      return;
    }

    const chunks: Buffer[] = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      try {
        const rawBody = Buffer.concat(chunks).toString('utf8');
        const parsed = rawBody ? JSON.parse(rawBody) : [];
        if (req.url === '/pipeline' && Array.isArray(parsed)) {
          const results = parsed.map((cmd) => ({
            result: executeSingleCommand(Array.isArray(cmd) ? cmd : []),
          }));
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(results));
          return;
        }

        const result = executeSingleCommand(Array.isArray(parsed) ? parsed : []);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ result }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: String(err) }));
      }
    });
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const { port } = server.address() as AddressInfo;

  return {
    baseUrl: `http://127.0.0.1:${port}`,
    token,
    data,
    commands,
    close: () => new Promise((resolve) => server.close(() => resolve())),
  };
}

async function withEnv(
  overrides: Record<string, string | undefined>,
  fn: () => Promise<void> | void
): Promise<void> {
  const prev = new Map<string, string | undefined>();
  for (const [k, v] of Object.entries(overrides)) {
    prev.set(k, process.env[k]);
    if (v === undefined) {
      delete process.env[k];
    } else {
      process.env[k] = v;
    }
  }
  try {
    await fn();
  } finally {
    for (const [k, v] of prev.entries()) {
      if (v === undefined) {
        delete process.env[k];
      } else {
        process.env[k] = v;
      }
    }
  }
}

async function startTestAppServer() {
  const app = createApiApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const { port } = server.address() as AddressInfo;
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

function extractCookiePair(
  setCookieHeader: string | null,
  expectHttpsFlags = false
): {
  cookieHeader: string;
  sessionId: string;
  raw: string;
} {
  assert.ok(setCookieHeader, 'Expected Set-Cookie header');
  assert.match(setCookieHeader, /HttpOnly/i);
  assert.match(setCookieHeader, /Max-Age=86400/i);
  if (expectHttpsFlags) {
    assert.match(setCookieHeader, /Secure/i);
    assert.match(setCookieHeader, /SameSite=None/i);
    assert.match(setCookieHeader, /Partitioned/i);
  }

  const firstPart = setCookieHeader.split(';')[0] || '';
  const cookies = parseCookies(firstPart);
  const sessionId = cookies[SESSION_COOKIE_NAME];
  assert.ok(sessionId && sessionId.length >= 32, 'Expected valid sessionId in cookie');
  return {
    cookieHeader: `${SESSION_COOKIE_NAME}=${sessionId}`,
    sessionId,
    raw: setCookieHeader,
  };
}

test('parseCookies and extractSessionIdFromCookie safely validate cookie format', () => {
  const parsed = parseCookies('foo=bar; wacana_session=' + 'a'.repeat(64));
  assert.equal(parsed.foo, 'bar');
  assert.equal(parsed.wacana_session, 'a'.repeat(64));

  const validReq = { headers: { cookie: `wacana_session=${'b'.repeat(64)}` } } as never;
  assert.equal(extractSessionIdFromCookie(validReq), 'b'.repeat(64));

  const invalidReq = { headers: { cookie: 'wacana_session=../../etc/passwd' } } as never;
  assert.equal(extractSessionIdFromCookie(invalidReq), null);
});

test('Upstash Redis stores 24h session:{id} on login, survives Vercel redeploy, supports Save/Edit/Delete Agenda, and deletes session on logout', async () => {
  const mockRedis = await startMockUpstashServer();
  const tmpDirA = fs.mkdtempSync(path.join(os.tmpdir(), 'wacana-redis-a-'));
  const tmpDirB = fs.mkdtempSync(path.join(os.tmpdir(), 'wacana-redis-b-'));
  const tmpDirC = fs.mkdtempSync(path.join(os.tmpdir(), 'wacana-redis-c-'));
  const missingBundle = path.join(os.tmpdir(), `missing-bundle-${Date.now()}.json`);

  try {
    await withEnv(
      {
        VERCEL: '1',
        UPSTASH_REDIS_REST_URL: mockRedis.baseUrl,
        UPSTASH_REDIS_REST_TOKEN: mockRedis.token,
        KV_REST_API_URL: undefined,
        KV_REST_API_TOKEN: undefined,
        WACANA_KV_KEY: 'wacana:test:upstash',
        WACANA_DATA_DIR: tmpDirA,
        WACANA_BUNDLED_STORE_PATH: missingBundle,
        ADMIN_PASSCODE: undefined,
      },
      async () => {
        resetStoreCacheForTesting();
        const lambdaA = await startTestAppServer();
        let activeCookie = '';
        let activeSessionId = '';
        let createdAgendaId = '';

        try {
          // 1. Setup first-run admin on Lambda A -> sets HttpOnly cookie & writes session:{id} to Upstash Redis with EX 86400
          const setupRes = await fetch(`${lambdaA.baseUrl}/api/auth/setup`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Forwarded-Proto': 'https',
              'Sec-Fetch-Site': 'cross-site',
              'X-Requested-With': 'WACANA-Admin',
            },
            body: JSON.stringify({
              name: 'Admin Patrol',
              email: 'admin@wacana-patrol.id',
              password: 'AmanPatrol2026!',
            }),
          });
          assert.equal(setupRes.status, 201);
          const setupJson = (await setupRes.json()) as { ok: boolean; admin: { id: string; role: string } };
          assert.equal(setupJson.ok, true);
          assert.equal(setupJson.admin.role, 'PRIMARY_OWNER');

          const cookieInfo = extractCookiePair(setupRes.headers.get('set-cookie'), true);
          activeCookie = cookieInfo.cookieHeader;
          activeSessionId = cookieInfo.sessionId;

          const redisSession = mockRedis.data.get(`${SESSION_KEY_PREFIX}${activeSessionId}`);
          assert.ok(redisSession, 'Expected session:{sessionId} stored in Upstash Redis');
          assert.equal(redisSession.exSeconds, SESSION_TTL_SECONDS);
          const storedSessionObj =
            typeof redisSession.value === 'string'
              ? JSON.parse(redisSession.value)
              : (redisSession.value as { userId: string; role: string });
          assert.equal(storedSessionObj.userId, setupJson.admin.id);
          assert.equal(storedSessionObj.role, 'PRIMARY_OWNER');
        } finally {
          await lambdaA.close();
        }

        // 2. Simulate full Vercel redeploy / cold container (fresh tmpDirB + reset module cache)
        process.env.WACANA_DATA_DIR = tmpDirB;
        resetStoreCacheForTesting();
        const lambdaB = await startTestAppServer();

        try {
          // Verify browser reload session restoration via GET /api/auth/session
          const sessionCheck = await fetch(`${lambdaB.baseUrl}/api/auth/session`, {
            headers: { Cookie: activeCookie },
          });
          assert.equal(sessionCheck.status, 200);
          const sessionCheckJson = (await sessionCheck.json()) as {
            ok: boolean;
            authenticated: boolean;
            admin: { email: string };
          };
          assert.equal(sessionCheckJson.authenticated, true);
          assert.equal(sessionCheckJson.admin.email, 'admin@wacana-patrol.id');

          // CSRF check: mutating route without X-Requested-With or matching Origin returns 403
          const csrfBlocked = await fetch(`${lambdaB.baseUrl}/api/content/agenda`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Cookie: activeCookie,
            },
            body: JSON.stringify({ title: 'Blocked CSRF Agenda' }),
          });
          assert.equal(csrfBlocked.status, 403);

          // Save Agenda on Lambda B using HttpOnly cookie checked against Upstash Redis
          const createAgendaRes = await fetch(`${lambdaB.baseUrl}/api/content/agenda`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Requested-With': 'WACANA-Admin',
              Cookie: activeCookie,
            },
            body: JSON.stringify({
              title: 'Rapat Kerja PAC Patrol 2026',
              date: '30 November 2026',
              day: '30',
              month: 'NOV',
              location: 'Aula MWC NU Patrol',
            }),
          });
          assert.equal(createAgendaRes.status, 201);
          const createdJson = (await createAgendaRes.json()) as { ok: boolean; item: { id: string; title: string } };
          createdAgendaId = createdJson.item.id;

          // Edit Agenda on Lambda B
          const editAgendaRes = await fetch(`${lambdaB.baseUrl}/api/content/agenda/${createdAgendaId}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'X-Requested-With': 'WACANA-Admin',
              Cookie: activeCookie,
            },
            body: JSON.stringify({
              title: 'Rapat Kerja PAC Patrol (Revisi Final)',
              status: 'open',
            }),
          });
          assert.equal(editAgendaRes.status, 200);
          const editedJson = (await editAgendaRes.json()) as { item: { title: string } };
          assert.equal(editedJson.item.title, 'Rapat Kerja PAC Patrol (Revisi Final)');

          // Delete Agenda on Lambda B
          const deleteAgendaRes = await fetch(`${lambdaB.baseUrl}/api/content/agenda/${createdAgendaId}`, {
            method: 'DELETE',
            headers: {
              'X-Requested-With': 'WACANA-Admin',
              Cookie: activeCookie,
            },
          });
          assert.equal(deleteAgendaRes.status, 200);

          // Logout deletes session:{sessionId} from Upstash Redis
          const logoutRes = await fetch(`${lambdaB.baseUrl}/api/auth/logout`, {
            method: 'POST',
            headers: {
              'X-Requested-With': 'WACANA-Admin',
              Cookie: activeCookie,
            },
          });
          assert.equal(logoutRes.status, 200);
          assert.equal(mockRedis.data.has(`${SESSION_KEY_PREFIX}${activeSessionId}`), false);
        } finally {
          await lambdaB.close();
        }

        // 3. Reusing logged-out cookie on Lambda C is rejected with exact Indonesian message
        process.env.WACANA_DATA_DIR = tmpDirC;
        resetStoreCacheForTesting();
        const lambdaC = await startTestAppServer();
        try {
          const rejectedRes = await fetch(`${lambdaC.baseUrl}/api/content/agenda`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Requested-With': 'WACANA-Admin',
              Cookie: activeCookie,
            },
            body: JSON.stringify({ title: 'Should Be Rejected' }),
          });
          assert.equal(rejectedRes.status, 401);
          const errJson = (await rejectedRes.json()) as { error: string };
          assert.match(errJson.error, /Sesi tidak valid, silakan login ulang/i);

          // Login again works across cold redeploy and creates a brand new session:{id} in Redis
          const loginRes = await fetch(`${lambdaC.baseUrl}/api/auth/login`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Requested-With': 'WACANA-Admin',
            },
            body: JSON.stringify({
              email: 'admin@wacana-patrol.id',
              password: 'AmanPatrol2026!',
            }),
          });
          assert.equal(loginRes.status, 200);
          const secondCookie = extractCookiePair(loginRes.headers.get('set-cookie'));
          assert.notEqual(secondCookie.sessionId, activeSessionId);
          assert.ok(mockRedis.data.has(`${SESSION_KEY_PREFIX}${secondCookie.sessionId}`));
        } finally {
          await lambdaC.close();
        }
      }
    );
  } finally {
    await mockRedis.close();
    fs.rmSync(tmpDirA, { recursive: true, force: true });
    fs.rmSync(tmpDirB, { recursive: true, force: true });
    fs.rmSync(tmpDirC, { recursive: true, force: true });
  }
});

test('Local non-Vercel fallback persists sessions on disk without in-memory Map and survives server restart', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wacana-local-sess-'));
  const missingBundle = path.join(os.tmpdir(), `missing-bundle-${Date.now()}.json`);

  try {
    await withEnv(
      {
        VERCEL: undefined,
        UPSTASH_REDIS_REST_URL: undefined,
        UPSTASH_REDIS_REST_TOKEN: undefined,
        KV_REST_API_URL: undefined,
        KV_REST_API_TOKEN: undefined,
        WACANA_DATA_DIR: tmpDir,
        WACANA_BUNDLED_STORE_PATH: missingBundle,
        ADMIN_PASSCODE: undefined,
      },
      async () => {
        resetStoreCacheForTesting();
        const server1 = await startTestAppServer();
        let sessionCookie = '';
        try {
          const setupRes = await fetch(`${server1.baseUrl}/api/auth/setup`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Requested-With': 'WACANA-Admin',
            },
            body: JSON.stringify({
              name: 'Local Admin',
              email: 'local@wacana.id',
              password: 'LocalAman2026!',
            }),
          });
          assert.equal(setupRes.status, 201);
          sessionCookie = extractCookiePair(setupRes.headers.get('set-cookie')).cookieHeader;
        } finally {
          await server1.close();
        }

        // Restart fresh server process/cache against same disk dir
        resetStoreCacheForTesting();
        const server2 = await startTestAppServer();
        try {
          const meRes = await fetch(`${server2.baseUrl}/api/auth/me`, {
            headers: { Cookie: sessionCookie },
          });
          assert.equal(meRes.status, 200);
          const meJson = (await meRes.json()) as { ok: boolean; admin: { email: string } };
          assert.equal(meJson.admin.email, 'local@wacana.id');
        } finally {
          await server2.close();
        }
      }
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('getUpstashConfig parses quoted env vars and prefixed Vercel Marketplace Redis variables', () => {
  const quoted = getUpstashConfig({
    UPSTASH_REDIS_REST_URL: ' "https://example-redis.upstash.io/" ',
    UPSTASH_REDIS_REST_TOKEN: " 'secret-token-123' ",
  } as NodeJS.ProcessEnv);
  assert.ok(quoted);
  assert.equal(quoted.url, 'https://example-redis.upstash.io');
  assert.equal(quoted.token, 'secret-token-123');
  assert.equal(quoted.provider, 'upstash-redis');

  const prefixed = getUpstashConfig({
    WACANA_KV_REST_API_URL: 'https://prefixed-kv.upstash.io',
    WACANA_KV_REST_API_TOKEN: 'prefixed-token',
  } as NodeJS.ProcessEnv);
  assert.ok(prefixed);
  assert.equal(prefixed.url, 'https://prefixed-kv.upstash.io');
  assert.equal(prefixed.token, 'prefixed-token');
});

test('Vercel custom domain emits SameSite=Lax Secure HttpOnly cookie and returns explicit 503 when Redis is missing', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wacana-domain-test-'));
  const missingBundle = path.join(os.tmpdir(), `missing-bundle-${Date.now()}.json`);
  const mockRedis = await startMockUpstashServer();

  try {
    // 1. Same-origin custom domain HTTPS login gets Secure; SameSite=Lax cookie
    await withEnv(
      {
        VERCEL: '1',
        UPSTASH_REDIS_REST_URL: mockRedis.baseUrl,
        UPSTASH_REDIS_REST_TOKEN: mockRedis.token,
        KV_REST_API_URL: undefined,
        KV_REST_API_TOKEN: undefined,
        WACANA_DATA_DIR: tmpDir,
        WACANA_BUNDLED_STORE_PATH: missingBundle,
        ADMIN_PASSCODE: undefined,
      },
      async () => {
        resetStoreCacheForTesting();
        const srv = await startTestAppServer();
        try {
          const setupRes = await fetch(`${srv.baseUrl}/api/auth/setup`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Forwarded-Proto': 'https',
              'X-Forwarded-Host': 'wacana.patrol.id',
              Origin: 'https://wacana.patrol.id',
              'X-Requested-With': 'WACANA-Admin',
            },
            body: JSON.stringify({
              name: 'Domain Admin',
              email: 'admin@patrol.id',
              password: 'DomainAman2026!',
            }),
          });
          assert.equal(setupRes.status, 201);
          const cookie = setupRes.headers.get('set-cookie') || '';
          assert.match(cookie, /HttpOnly/i);
          assert.match(cookie, /Secure/i);
          assert.match(cookie, /SameSite=Lax/i);
          assert.doesNotMatch(cookie, /Partitioned/i);
        } finally {
          await srv.close();
        }
      }
    );

    // 2. Missing Redis on Vercel returns actionable 503 instead of opaque 500
    await withEnv(
      {
        VERCEL: '1',
        UPSTASH_REDIS_REST_URL: undefined,
        UPSTASH_REDIS_REST_TOKEN: undefined,
        KV_REST_API_URL: undefined,
        KV_REST_API_TOKEN: undefined,
        WACANA_DATA_DIR: tmpDir,
        WACANA_BUNDLED_STORE_PATH: missingBundle,
        ADMIN_PASSCODE: undefined,
      },
      async () => {
        resetStoreCacheForTesting();
        const srv = await startTestAppServer();
        try {
          const loginRes = await fetch(`${srv.baseUrl}/api/auth/login`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Requested-With': 'WACANA-Admin',
            },
            body: JSON.stringify({
              email: 'admin@patrol.id',
              password: 'DomainAman2026!',
            }),
          });
          assert.equal(loginRes.status, 503);
          const json = (await loginRes.json()) as { code?: string; error?: string };
          assert.equal(json.code, 'UPSTASH_NOT_CONFIGURED');
          assert.match(json.error || '', /UPSTASH_REDIS_REST_URL/i);
        } finally {
          await srv.close();
        }
      }
    );
  } finally {
    await mockRedis.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
