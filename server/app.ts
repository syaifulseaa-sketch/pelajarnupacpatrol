import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import {
  clearSessionCookie,
  createRequireAdmin,
  extractSessionIdFromCookie,
  hashPassword,
  isTrustedSameOriginOrCustomHeader,
  setSessionCookie,
  verifyEnvPasscode,
  verifyPassword,
  type AuthenticatedRequest,
} from './auth.ts';
import {
  createAdminSession,
  deleteAdminSession,
  getAdminSession,
  hasUpstashRedis,
  UpstashSessionError,
} from '../lib/upstash.ts';
import { buildRobotsTxt, buildSitemapXml, resolvePublicOrigin } from './domain-seo.ts';
import { decryptVaultSecret, encryptVaultSecret } from './vault-crypto.ts';
import {
  appendAudit,
  ensureStoreLoaded,
  getStorageInfo,
  getStore,
  getUploadedImageAsync,
  hasRemoteKv,
  isEphemeralServerless,
  resolveDataDir,
  saveStoreAsync,
  saveUploadedImageAsync,
  toPublicAdmin,
} from './store.ts';
import {
  buildAnalyticsCsvReport,
  buildAnalyticsSummary,
  getAnalyticsCsvFilename,
  recordArticleRead,
  recordUniqueVisit,
  shouldRecordArticleRead,
} from '../src/lib/analytics-utils.ts';
import {
  generateSmartMotivations,
  MOTIVATION_MILESTONES,
} from '../src/lib/motivation-engine.ts';
import { sortVaultEntries, validateVaultInput } from '../src/lib/vault-utils.ts';
import {
  attachPublicationReadCounts,
  DEFAULT_PUBLICATION_IMAGE,
  generateTrackingCode,
  parseImageDataUrl,
  sanitizeImageSource,
  sanitizeSafeUrl,
  searchWacanaContent,
  slugifyTitle,
  validateNewPassword,
} from '../src/lib/wacana-utils.ts';
import type {
  AdminVaultEntry,
  AgendaItem,
  AspirasiItem,
  AspirasiStatus,
  KnowledgeEntry,
  Leader,
  MotivationMilestone,
  MotivationSettings,
  MotivationSourceMode,
  MotivationTone,
  Publication,
  PublicationCategory,
  ReadingMotivationItem,
  TickerItem,
} from '../src/types/wacana.ts';

export function createApiApp(): express.Express {
  const app = express();

  app.set('trust proxy', true);
  app.use(express.json({ limit: '5mb' }));

  const asyncHandler =
    (
      fn: (req: express.Request, res: express.Response, next: express.NextFunction) => Promise<void> | void
    ) =>
    (req: express.Request, res: express.Response, next: express.NextFunction) => {
      Promise.resolve(fn(req, res, next)).catch(next);
    };

  const baseDataDir = resolveDataDir();
  const uploadsDir = path.join(baseDataDir, 'uploads');
  try {
    fs.mkdirSync(uploadsDir, { recursive: true });
  } catch {
    // ignore mkdir errors on read-only serverless environments
  }

  app.use(
    '/uploads',
    express.static(uploadsDir, {
      dotfiles: 'deny',
      index: false,
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      },
    })
  );

  app.get(
    '/uploads/:fileId',
    asyncHandler(async (req, res, next) => {
      const fileId = (req.params.fileId || '').trim();
      const image = await getUploadedImageAsync(fileId);
      if (!image) {
        next();
        return;
      }
      res.setHeader('Content-Type', image.mime);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.send(image.bytes);
    })
  );

  app.use(
    '/api',
    asyncHandler(async (_req, _res, next) => {
      await ensureStoreLoaded({ forceRefresh: hasRemoteKv() });
      next();
    })
  );

  const requireAdmin = createRequireAdmin();

  const analyticsSubscribers = new Set<express.Response>();
  const aspirasiSubscribers = new Set<express.Response>();
  const recentReadSessions = new Map<string, number>();

  const geminiApiKey = (process.env.GEMINI_API_KEY || '').trim();
  const geminiClient = geminiApiKey
    ? new GoogleGenAI({
        apiKey: geminiApiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      })
    : null;

  function sanitizeMotivationList(rawList: unknown, prefixId: string): ReadingMotivationItem[] {
    if (!Array.isArray(rawList)) return [];
    const cleaned: ReadingMotivationItem[] = [];
    for (const entry of rawList) {
      if (!entry || typeof entry !== 'object') continue;
      const candidate = entry as Partial<ReadingMotivationItem>;
      const milestone = Number(candidate.milestone) as MotivationMilestone;
      if (!MOTIVATION_MILESTONES.includes(milestone)) continue;
      const text = typeof candidate.text === 'string' ? candidate.text.trim().slice(0, 420) : '';
      if (!text) continue;
      const source =
        candidate.source === 'ai' || candidate.source === 'manual' || candidate.source === 'category'
          ? candidate.source
          : 'manual';
      cleaned.push({
        id:
          typeof candidate.id === 'string' && candidate.id.trim()
            ? candidate.id.trim().slice(0, 64)
            : `${prefixId}-${milestone}`,
        milestone,
        text,
        source,
      });
    }
    return cleaned;
  }

  function getAnalyticsPayload() {
    const store = getStore();
    return buildAnalyticsSummary(store.analytics, store.publications);
  }

  function getAspirasiSnapshotPayload() {
    const store = getStore();
    const items = [...store.aspirasi].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    const unrespondedCount = items.filter((a) => a.status === 'Diterima').length;
    return { items, unrespondedCount };
  }

  function broadcastAnalyticsUpdate() {
    if (analyticsSubscribers.size === 0) return;
    const payload = JSON.stringify(getAnalyticsPayload());
    for (const res of analyticsSubscribers) {
      try {
        res.write(`event: analytics\ndata: ${payload}\n\n`);
      } catch {
        analyticsSubscribers.delete(res);
      }
    }
  }

  function broadcastAspirasiEvent(
    eventName: 'aspirasi:created' | 'aspirasi:updated',
    item: AspirasiItem
  ) {
    if (aspirasiSubscribers.size === 0) return;
    const { unrespondedCount } = getAspirasiSnapshotPayload();
    const payload = JSON.stringify({ item, unrespondedCount });
    for (const res of aspirasiSubscribers) {
      try {
        res.write(`event: ${eventName}\ndata: ${payload}\n\n`);
      } catch {
        aspirasiSubscribers.delete(res);
      }
    }
  }

  // Dynamic custom-domain SEO endpoints (automatically match any attached domain)
  app.get('/robots.txt', (req, res) => {
    const origin = resolvePublicOrigin(req);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=3600');
    res.send(buildRobotsTxt(origin));
  });

  app.get(
    '/sitemap.xml',
    asyncHandler(async (req, res) => {
      await ensureStoreLoaded({ forceRefresh: hasRemoteKv() });
      const origin = resolvePublicOrigin(req);
      const store = getStore();
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=3600');
      res.send(buildSitemapXml(origin, store.publications));
    })
  );

  // Healthcheck
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'wacana-api',
      vercel: Boolean(process.env.VERCEL),
      redisConfigured: hasUpstashRedis(),
      storageInfo: getStorageInfo(),
    });
  });

  // Public bootstrap bundle
  app.get('/api/public/bundle', (_req, res) => {
    const store = getStore();
    const published = store.publications
      .filter((p) => p.status === 'PUBLISHED')
      .sort((a, b) => a.order - b.order);
    res.json({
      ok: true,
      data: {
        settings: store.settings,
        blocks: store.blocks,
        publications: attachPublicationReadCounts(published, store.analytics.articleReads),
        agendas: [...store.agendas].sort((a, b) => a.order - b.order),
        leaders: store.leaders
          .filter((l) => !l.archived)
          .sort((a, b) => a.order - b.order),
        ticker: store.ticker
          .filter((t) => t.active)
          .sort((a, b) => b.priority - a.priority || a.order - b.order),
        repositories: store.repositories,
        motivationSettings: store.motivationSettings,
      },
    });
  });

  // Public global search
  app.get('/api/content/global-search', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const store = getStore();
    const results = searchWacanaContent(q, store, false);
    res.json({
      ok: true,
      results: {
        ...results,
        publications: attachPublicationReadCounts(results.publications, store.analytics.articleReads),
      },
    });
  });

  // Public real-time analytics tracking (privacy-safe SHA-256 hashed visitor token)
  app.post(
    '/api/analytics/visit',
    asyncHandler(async (req, res) => {
      const rawVisitorId =
        typeof req.body?.visitorId === 'string' && req.body.visitorId.trim().length >= 6
          ? req.body.visitorId.trim().slice(0, 128)
          : `${req.ip || 'anon'}|${req.get('user-agent') || 'ua'}`;

      const visitorHash = crypto
        .createHash('sha256')
        .update(`wacana-visit:${rawVisitorId}`)
        .digest('hex')
        .slice(0, 24);

      const store = getStore();
      const { state, isNewVisitor } = recordUniqueVisit(store.analytics, visitorHash);
      store.analytics = state;
      await saveStoreAsync(store);
      broadcastAnalyticsUpdate();

      res.json({ ok: true, isNewVisitor });
    })
  );

  app.post(
    '/api/analytics/read/:id',
    asyncHandler(async (req, res) => {
      const pubId = (req.params.id || '').trim();
      const store = getStore();
      const pub = store.publications.find((p) => p.id === pubId && p.status === 'PUBLISHED');
      if (!pub) {
        res.status(404).json({ ok: false, error: 'Publikasi tidak ditemukan.' });
        return;
      }

      const rawSessionId =
        typeof req.body?.sessionId === 'string' && req.body.sessionId.trim().length >= 4
          ? req.body.sessionId.trim().slice(0, 128)
          : typeof req.body?.visitorId === 'string' && req.body.visitorId.trim().length >= 6
            ? req.body.visitorId.trim().slice(0, 128)
            : `${req.ip || 'anon'}|${req.get('user-agent') || 'ua'}`;

      const sessionHash = crypto
        .createHash('sha256')
        .update(`wacana-read-session:${rawSessionId}`)
        .digest('hex')
        .slice(0, 24);

      const counted = shouldRecordArticleRead(recentReadSessions, pub.id, sessionHash);
      if (counted) {
        store.analytics = recordArticleRead(store.analytics, pub.id);
        await saveStoreAsync(store);
        broadcastAnalyticsUpdate();
      }

      res.json({
        ok: true,
        publicationId: pub.id,
        reads: store.analytics.articleReads[pub.id] || 0,
        counted,
      });
    })
  );

  // Public aspirasi submission & tracking lookup
  app.post(
    '/api/aspirasi',
    asyncHandler(async (req, res) => {
      const { name, email, category, message } = req.body ?? {};
      if (
        typeof name !== 'string' ||
        name.trim().length < 2 ||
        typeof email !== 'string' ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
        typeof category !== 'string' ||
        !category.trim() ||
        typeof message !== 'string' ||
        message.trim().length < 10 ||
        message.trim().length > 2000
      ) {
        res.status(400).json({
          ok: false,
          error: 'Lengkapi nama, email valid, kategori, dan pesan minimal 10 karakter.',
        });
        return;
      }

      const store = getStore();
      const nextNum = store.aspirasi.length + 1;
      const now = new Date().toISOString();
      const entry: AspirasiItem = {
        id: `asp-${crypto.randomUUID().slice(0, 8)}`,
        trackingCode: generateTrackingCode(nextNum),
        name: name.trim().slice(0, 120),
        email: email.trim().slice(0, 160),
        category: category.trim().slice(0, 80),
        message: message.trim(),
        status: 'Diterima',
        adminNote: 'Aspirasi telah dicatat oleh sistem dan menunggu peninjauan sekretariat.',
        createdAt: now,
        updatedAt: now,
      };
      store.aspirasi = [entry, ...store.aspirasi];
      appendAudit(store, 'Publik', 'ASPIRASI_SUBMIT', entry.trackingCode, `Kategori: ${entry.category}`);
      await saveStoreAsync(store);
      broadcastAspirasiEvent('aspirasi:created', entry);

      res.status(201).json({ ok: true, item: entry });
    })
  );

  app.get('/api/aspirasi/track/:code', (req, res) => {
    const code = (req.params.code || '').trim().toUpperCase();
    const store = getStore();
    const found = store.aspirasi.find((a) => a.trackingCode.toUpperCase() === code);
    if (!found) {
      res.status(404).json({ ok: false, error: 'Nomor lacak aspirasi tidak ditemukan.' });
      return;
    }
    res.json({
      ok: true,
      item: {
        trackingCode: found.trackingCode,
        category: found.category,
        status: found.status,
        adminNote: found.adminNote,
        createdAt: found.createdAt,
        updatedAt: found.updatedAt,
      },
    });
  });

  // Auth status (never exposes passwords, hashes, or stored admin email)
  app.get('/api/auth/status', (_req, res) => {
    const store = getStore();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const envOverrideActive = envPasscode.length > 0;
    const requiresSetup = !envOverrideActive && !store.adminAuth.passwordHash;
    res.json({
      ok: true,
      requiresSetup,
      envOverrideActive,
      storageInfo: getStorageInfo(),
    });
  });

  // Session check endpoint using HttpOnly cookie + Redis (never returns 401 or 500 for public guests)
  app.get(
    '/api/auth/session',
    asyncHandler(async (req, res) => {
      const sessionId = extractSessionIdFromCookie(req);
      if (!sessionId) {
        res.json({ ok: true, authenticated: false, admin: null });
        return;
      }
      try {
        const session = await getAdminSession(sessionId);
        if (!session) {
          clearSessionCookie(req, res);
          res.json({ ok: true, authenticated: false, admin: null });
          return;
        }
        res.json({
          ok: true,
          authenticated: true,
          admin: {
            id: session.userId,
            name: session.name,
            email: session.email,
            role: session.role,
          },
        });
      } catch (err) {
        if (err instanceof UpstashSessionError) {
          res.json({
            ok: true,
            authenticated: false,
            admin: null,
            warning: err.message,
          });
          return;
        }
        throw err;
      }
    })
  );

  // One-time first-run password claim (atomic lock once claimed or when ADMIN_PASSCODE is set)
  app.post(
    '/api/auth/setup',
    asyncHandler(async (req, res) => {
      const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
      const store = getStore();
      if (envPasscode.length > 0 || store.adminAuth.passwordHash) {
        res.status(409).json({
          ok: false,
          error: 'Kata sandi admin sudah ditetapkan. Silakan masuk menggunakan kata sandi aktif.',
        });
        return;
      }

      const { email, name, password } = req.body ?? {};
      const check = validateNewPassword(password);
      if (!check.valid) {
        res.status(400).json({ ok: false, error: check.error });
        return;
      }

      if (typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        store.adminAuth.email = email.trim().toLowerCase();
      }
      if (typeof name === 'string' && name.trim().length >= 2) {
        store.adminAuth.name = name.trim().slice(0, 120);
      }

      store.adminAuth.passwordHash = hashPassword(password);
      store.adminAuth.passwordUpdatedAt = new Date().toISOString();
      store.adminAuth.tokenVersion += 1;

      const admin = toPublicAdmin(store.adminAuth);
      const { sessionId } = await createAdminSession(admin);
      appendAudit(
        store,
        admin.name,
        'PASSWORD_CLAIMED',
        admin.email,
        'Kata sandi admin baru berhasil ditetapkan pada aktivasi pertama.'
      );
      await saveStoreAsync(store);
      setSessionCookie(req, res, sessionId);

      res.status(201).json({ ok: true, admin });
    })
  );

  // Login endpoint
  app.post(
    '/api/auth/login',
    asyncHandler(async (req, res) => {
      let bodyObj = req.body;
      if (typeof bodyObj === 'string') {
        try {
          bodyObj = JSON.parse(bodyObj);
        } catch {
          bodyObj = {};
        }
      }
      const { email, password } = (bodyObj && typeof bodyObj === 'object' ? bodyObj : {}) as {
        email?: unknown;
        password?: unknown;
      };
      if (typeof email !== 'string' || typeof password !== 'string' || !password) {
        res.status(400).json({ ok: false, error: 'Email dan kata sandi wajib diisi.' });
        return;
      }

      const store = getStore();
      const storedEmail = String(store.adminAuth?.email || '').trim().toLowerCase();
      if (!storedEmail || email.trim().toLowerCase() !== storedEmail) {
        res.status(401).json({ ok: false, error: 'Email atau kata sandi tidak cocok.' });
        return;
      }

      const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
      let authenticated = false;
      if (envPasscode.length > 0) {
        authenticated = verifyEnvPasscode(password, envPasscode);
      } else if (store.adminAuth.passwordHash) {
        authenticated = verifyPassword(password, store.adminAuth.passwordHash);
      } else {
        res.status(409).json({
          ok: false,
          error: 'Kata sandi baru belum ditetapkan. Lengkapi aktivasi kata sandi admin terlebih dahulu.',
        });
        return;
      }

      if (!authenticated) {
        appendAudit(store, email.trim(), 'LOGIN_FAILED', 'Konsol Admin', 'Percobaan masuk gagal.');
        await saveStoreAsync(store);
        res.status(401).json({ ok: false, error: 'Email atau kata sandi tidak cocok.' });
        return;
      }

      const admin = toPublicAdmin(store.adminAuth);
      const { sessionId } = await createAdminSession(admin);
      appendAudit(store, admin.name, 'LOGIN_SUCCESS', admin.email, 'Masuk ke konsol redaksi.');
      await saveStoreAsync(store);
      setSessionCookie(req, res, sessionId);

      res.json({ ok: true, admin });
    })
  );

  app.get('/api/auth/me', requireAdmin, (req: AuthenticatedRequest, res) => {
    const session = req.adminPayload!;
    res.json({
      ok: true,
      admin: {
        id: session.userId,
        name: session.name,
        email: session.email,
        role: session.role,
      },
    });
  });

  app.post(
    '/api/auth/logout',
    asyncHandler(async (req, res) => {
      if (!isTrustedSameOriginOrCustomHeader(req)) {
        res.status(403).json({
          ok: false,
          code: 'CSRF_FORBIDDEN',
          error: 'Permintaan lintas domain tidak diizinkan.',
        });
        return;
      }

      const sessionId = extractSessionIdFromCookie(req);
      const store = getStore();
      if (sessionId) {
        const existingSession = await getAdminSession(sessionId);
        await deleteAdminSession(sessionId);
        if (existingSession) {
          appendAudit(
            store,
            existingSession.name || 'Admin',
            'LOGOUT',
            existingSession.email || store.adminAuth.email,
            'Keluar dari sesi konsol admin.'
          );
          await saveStoreAsync(store);
        }
      }
      clearSessionCookie(req, res);
      res.json({ ok: true });
    })
  );

  app.put(
    '/api/auth/account',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const { name, email } = req.body ?? {};
      if (
        typeof name !== 'string' ||
        name.trim().length < 2 ||
        typeof email !== 'string' ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ) {
        res.status(400).json({ ok: false, error: 'Nama minimal 2 karakter dan email harus valid.' });
        return;
      }
      const store = getStore();
      store.adminAuth.name = name.trim().slice(0, 120);
      store.adminAuth.email = email.trim().toLowerCase().slice(0, 160);
      const admin = toPublicAdmin(store.adminAuth);
      appendAudit(store, admin.name, 'ACCOUNT_UPDATE', admin.email, 'Profil & email akun diperbarui.');
      await saveStoreAsync(store);

      if (req.sessionId) {
        await deleteAdminSession(req.sessionId);
      }
      const { sessionId: rotatedSessionId } = await createAdminSession(admin);
      setSessionCookie(req, res, rotatedSessionId);
      res.json({ ok: true, admin });
    })
  );

  app.put(
    '/api/auth/password',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const { currentPassword, newPassword } = req.body ?? {};
      if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
        res.status(400).json({ ok: false, error: 'Kata sandi saat ini dan kata sandi baru wajib diisi.' });
        return;
      }

      const store = getStore();
      const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
      if (envPasscode.length > 0) {
        res.status(400).json({
          ok: false,
          error: 'Sandi dikelola oleh variabel environment ADMIN_PASSCODE di Secrets server.',
        });
        return;
      }

      if (!store.adminAuth.passwordHash && isEphemeralServerless()) {
        res.status(409).json({
          ok: false,
          error:
            'Penyimpanan permanen Upstash Redis belum terhubung di Environment Variables Vercel sehingga instansi serverless baru belum menyimpan hash sandi.',
        });
        return;
      }

      if (!store.adminAuth.passwordHash || !verifyPassword(currentPassword, store.adminAuth.passwordHash)) {
        res.status(401).json({ ok: false, error: 'Kata sandi saat ini tidak sesuai.' });
        return;
      }

      const check = validateNewPassword(newPassword);
      if (!check.valid) {
        res.status(400).json({ ok: false, error: check.error });
        return;
      }
      if (currentPassword === newPassword) {
        res.status(400).json({ ok: false, error: 'Kata sandi baru harus berbeda dari kata sandi saat ini.' });
        return;
      }

      store.adminAuth.passwordHash = hashPassword(newPassword);
      store.adminAuth.passwordUpdatedAt = new Date().toISOString();
      store.adminAuth.tokenVersion += 1;

      const admin = toPublicAdmin(store.adminAuth);
      appendAudit(
        store,
        admin.name,
        'PASSWORD_CHANGED',
        admin.email,
        'Kata sandi admin berhasil diperbarui dan sesi lama dirotasi.'
      );
      await saveStoreAsync(store);

      if (req.sessionId) {
        await deleteAdminSession(req.sessionId);
      }
      const { sessionId: rotatedSessionId } = await createAdminSession(admin);
      setSessionCookie(req, res, rotatedSessionId);
      res.json({ ok: true, admin });
    })
  );

  // Admin full dashboard snapshot
  app.get('/api/dashboard', requireAdmin, (_req, res) => {
    const store = getStore();
    const sortedPubs = [...store.publications].sort((a, b) => a.order - b.order);
    res.json({
      ok: true,
      data: {
        settings: store.settings,
        blocks: store.blocks,
        publications: attachPublicationReadCounts(sortedPubs, store.analytics.articleReads),
        agendas: [...store.agendas].sort((a, b) => a.order - b.order),
        leaders: [...store.leaders].sort((a, b) => a.order - b.order),
        ticker: [...store.ticker].sort((a, b) => b.priority - a.priority || a.order - b.order),
        aspirasi: store.aspirasi,
        auditLogs: store.auditLogs,
        repositories: store.repositories,
        motivationSettings: store.motivationSettings,
        analytics: buildAnalyticsSummary(store.analytics, store.publications),
        storageInfo: getStorageInfo(),
      },
    });
  });

  // Admin analytics summary, CSV archive export & real-time SSE stream
  app.get('/api/analytics/summary', requireAdmin, (_req, res) => {
    res.json({ ok: true, summary: getAnalyticsPayload() });
  });

  app.get(
    '/api/analytics/export',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const now = new Date();
      const store = getStore();
      const csv = buildAnalyticsCsvReport(store.analytics, store.publications, now);
      const filename = getAnalyticsCsvFilename(now);

      appendAudit(
        store,
        req.adminPayload?.name || 'Admin',
        'ANALYTICS_EXPORT',
        filename,
        `Ekspor laporan analitik CSV (${store.analytics.totalUniqueVisitors} kunjungan unik, ${store.publications.length} artikel).`
      );
      await saveStoreAsync(store);

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Cache-Control', 'no-store');
      res.send(csv);
    })
  );

  app.get('/api/analytics/stream', requireAdmin, (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    analyticsSubscribers.add(res);
    res.write(`event: analytics\ndata: ${JSON.stringify(getAnalyticsPayload())}\n\n`);

    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
        analyticsSubscribers.delete(res);
      }
    }, 20000);

    req.on('close', () => {
      clearInterval(keepAlive);
      analyticsSubscribers.delete(res);
    });
  });

  // Real-time authenticated SSE stream for incoming / unresponded aspirasi alerts
  app.get('/api/aspirasi/stream', requireAdmin, (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    aspirasiSubscribers.add(res);
    res.write(`event: snapshot\ndata: ${JSON.stringify(getAspirasiSnapshotPayload())}\n\n`);

    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
        aspirasiSubscribers.delete(res);
      }
    }, 20000);

    req.on('close', () => {
      clearInterval(keepAlive);
      aspirasiSubscribers.delete(res);
    });
  });

  // Authenticated Image Upload (base64 dataUrl validated by magic bytes, <= 5MB)
  app.post(
    '/api/uploads/image',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const { dataUrl, filename } = req.body ?? {};
      const parsed = parseImageDataUrl(dataUrl);
      if (!parsed.ok) {
        res.status(400).json({ ok: false, error: parsed.error });
        return;
      }

      const fileId = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${parsed.ext}`;
      const saved = await saveUploadedImageAsync(fileId, uploadsDir, parsed.mime, parsed.bytes);
      if (!saved) {
        res.status(500).json({ ok: false, error: 'Gagal menyimpan berkas gambar di server.' });
        return;
      }
      const url = `/uploads/${fileId}`;

      const store = getStore();
      const safeLabel =
        typeof filename === 'string' && filename.trim()
          ? filename.trim().slice(0, 80)
          : fileId;
      appendAudit(
        store,
        req.adminPayload?.name || 'Admin',
        'IMAGE_UPLOAD',
        safeLabel,
        `Unggah foto artikel (${parsed.mime})`
      );
      await saveStoreAsync(store);

      res.status(201).json({ ok: true, url, mime: parsed.mime });
    })
  );

  // Publications CRUD
  app.post(
    '/api/content/publications',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const b = req.body ?? {};
      if (typeof b.title !== 'string' || b.title.trim().length < 4) {
        res.status(400).json({ ok: false, error: 'Judul publikasi minimal 4 karakter.' });
        return;
      }
      const store = getStore();
      const finalTitle = b.title.trim();
      const safeImage = sanitizeImageSource(
        typeof b.image === 'string' ? b.image : '',
        DEFAULT_PUBLICATION_IMAGE
      );
      const captionText =
        typeof b.imageCaption === 'string' && b.imageCaption.trim()
          ? b.imageCaption.trim().slice(0, 180)
          : finalTitle;
      const sanitizedGallery = Array.isArray(b.gallery)
        ? b.gallery
            .map((g: { url?: string; caption?: string }) => ({
              url: sanitizeImageSource(typeof g?.url === 'string' ? g.url : '', ''),
              caption:
                typeof g?.caption === 'string' && g.caption.trim()
                  ? g.caption.trim().slice(0, 180)
                  : finalTitle,
            }))
            .filter((g: { url: string }) => Boolean(g.url))
        : [];

      const parsedDate =
        typeof b.publishedAt === 'string' && b.publishedAt.trim() && !Number.isNaN(new Date(b.publishedAt).getTime())
          ? new Date(b.publishedAt).toISOString()
          : new Date().toISOString();

      const newId = `pub-${crypto.randomUUID().slice(0, 8)}`;
      const customMotivations = sanitizeMotivationList(b.customMotivations, `mot-${newId}`);

      const item: Publication = {
        id: newId,
        slug: slugifyTitle(finalTitle) || `pub-${Date.now()}`,
        kicker: (typeof b.kicker === 'string' && b.kicker.trim()) || b.category || 'Berita',
        title: finalTitle,
        excerpt: typeof b.excerpt === 'string' ? b.excerpt.trim() : '',
        body: typeof b.body === 'string' ? b.body.trim() : '',
        pullQuote: typeof b.pullQuote === 'string' ? b.pullQuote.trim() : '',
        authorName: (typeof b.authorName === 'string' && b.authorName.trim()) || 'Redaksi WACANA',
        authorRole: (typeof b.authorRole === 'string' && b.authorRole.trim()) || 'Tim Redaksi',
        contributors: typeof b.contributors === 'string' ? b.contributors.trim().slice(0, 180) : '',
        category: b.category || 'Berita',
        image: safeImage,
        gallery: sanitizedGallery.length > 0 ? sanitizedGallery : [{ url: safeImage, caption: captionText }],
        featured: Boolean(b.featured),
        status: b.status === 'DRAFT' ? 'DRAFT' : 'PUBLISHED',
        publishedAt: parsedDate,
        order: store.publications.length + 1,
        motivationEnabled: typeof b.motivationEnabled === 'boolean' ? b.motivationEnabled : true,
        ...(customMotivations.length > 0 ? { customMotivations } : {}),
      };
      store.publications = [item, ...store.publications];
      appendAudit(store, req.adminPayload?.name || 'Admin', 'PUBLICATION_CREATE', item.title, `Status: ${item.status}`);
      await saveStoreAsync(store);
      broadcastAnalyticsUpdate();
      res.status(201).json({ ok: true, item: { ...item, readCount: 0 } });
    })
  );

  app.put(
    '/api/content/publications/:id',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const store = getStore();
      const idx = store.publications.findIndex((p) => p.id === req.params.id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: 'Publikasi tidak ditemukan.' });
        return;
      }
      const prev = store.publications[idx];
      const b = req.body ?? {};
      const nextTitle = typeof b.title === 'string' && b.title.trim() ? b.title.trim() : prev.title;
      const nextImage =
        typeof b.image === 'string'
          ? sanitizeImageSource(b.image, DEFAULT_PUBLICATION_IMAGE)
          : prev.image;
      const nextCaption =
        typeof b.imageCaption === 'string' && b.imageCaption.trim()
          ? b.imageCaption.trim().slice(0, 180)
          : nextTitle;

      let nextGallery = prev.gallery;
      if (Array.isArray(b.gallery) && b.gallery.length > 0) {
        const cleaned = b.gallery
          .map((g: { url?: string; caption?: string }) => ({
            url: sanitizeImageSource(typeof g?.url === 'string' ? g.url : '', ''),
            caption:
              typeof g?.caption === 'string' && g.caption.trim()
                ? g.caption.trim().slice(0, 180)
                : nextCaption,
          }))
          .filter((g: { url: string }) => Boolean(g.url));
        if (cleaned.length > 0) nextGallery = cleaned;
      } else if (typeof b.image === 'string' || typeof b.imageCaption === 'string') {
        const rest = (prev.gallery || []).slice(1);
        nextGallery = [{ url: nextImage, caption: nextCaption }, ...rest];
      }

      const nextPublishedAt =
        typeof b.publishedAt === 'string' &&
        b.publishedAt.trim() &&
        !Number.isNaN(new Date(b.publishedAt).getTime())
          ? new Date(b.publishedAt).toISOString()
          : prev.publishedAt;

      const customMotivations =
        b.customMotivations !== undefined
          ? sanitizeMotivationList(b.customMotivations, `mot-${prev.id}`)
          : prev.customMotivations;

      const updated: Publication = {
        ...prev,
        title: nextTitle,
        kicker: typeof b.kicker === 'string' ? b.kicker.trim() : prev.kicker,
        excerpt: typeof b.excerpt === 'string' ? b.excerpt.trim() : prev.excerpt,
        body: typeof b.body === 'string' ? b.body.trim() : prev.body,
        pullQuote: typeof b.pullQuote === 'string' ? b.pullQuote.trim() : prev.pullQuote,
        authorName:
          typeof b.authorName === 'string' && b.authorName.trim()
            ? b.authorName.trim()
            : prev.authorName,
        authorRole:
          typeof b.authorRole === 'string' && b.authorRole.trim()
            ? b.authorRole.trim()
            : prev.authorRole,
        contributors:
          typeof b.contributors === 'string'
            ? b.contributors.trim().slice(0, 180)
            : prev.contributors,
        category: b.category || prev.category,
        image: nextImage,
        gallery: nextGallery,
        featured: typeof b.featured === 'boolean' ? b.featured : prev.featured,
        status: b.status === 'DRAFT' || b.status === 'PUBLISHED' ? b.status : prev.status,
        publishedAt: nextPublishedAt,
        updatedAt: new Date().toISOString(),
        motivationEnabled:
          typeof b.motivationEnabled === 'boolean' ? b.motivationEnabled : prev.motivationEnabled,
        customMotivations,
      };
      delete updated.readCount;
      store.publications[idx] = updated;
      appendAudit(store, req.adminPayload?.name || 'Admin', 'PUBLICATION_UPDATE', updated.title, `Status: ${updated.status}`);
      await saveStoreAsync(store);
      broadcastAnalyticsUpdate();
      res.json({
        ok: true,
        item: { ...updated, readCount: store.analytics.articleReads[updated.id] || 0 },
      });
    })
  );

  // Dynamic Reading Motivation settings & AI generator
  app.put(
    '/api/content/motivation-settings',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const b = req.body ?? {};
      const store = getStore();
      const prev = store.motivationSettings;

      const validMode: MotivationSourceMode =
        b.mode === 'ai' || b.mode === 'manual' || b.mode === 'auto' ? b.mode : prev.mode;
      const validTone: MotivationTone =
        b.tone === 'inspiratif' ||
        b.tone === 'reflektif' ||
        b.tone === 'akademik' ||
        b.tone === 'gerakan'
          ? b.tone
          : prev.tone;

      const nextCustomByCategory: MotivationSettings['customByCategory'] = {
        ...(prev.customByCategory || {}),
      };

      if (b.customByCategory && typeof b.customByCategory === 'object') {
        const allowedCats: PublicationCategory[] = [
          'Berita',
          'Opini',
          'Pendidikan',
          'Kaderisasi',
          'Komunikasi',
          'Dokumentasi',
        ];
        for (const cat of allowedCats) {
          if (b.customByCategory[cat] !== undefined) {
            const sanitized = sanitizeMotivationList(b.customByCategory[cat], `cat-${cat}`);
            if (sanitized.length > 0) {
              nextCustomByCategory[cat] = sanitized;
            } else {
              delete nextCustomByCategory[cat];
            }
          }
        }
      }

      const updatedSettings: MotivationSettings = {
        enabled: typeof b.enabled === 'boolean' ? b.enabled : prev.enabled,
        mode: validMode,
        tone: validTone,
        customByCategory: nextCustomByCategory,
      };

      store.motivationSettings = updatedSettings;
      appendAudit(
        store,
        req.adminPayload?.name || 'Admin',
        'MOTIVATION_SETTINGS_UPDATE',
        'Dynamic Reading Motivation',
        `Aktif: ${updatedSettings.enabled ? 'Ya' : 'Tidak'}, Mode: ${updatedSettings.mode}, Gaya: ${updatedSettings.tone}`
      );
      await saveStoreAsync(store);
      res.json({ ok: true, settings: updatedSettings });
    })
  );

  app.post('/api/motivation/generate', requireAdmin, async (req, res) => {
    const b = req.body ?? {};
    const title = typeof b.title === 'string' ? b.title.trim() : '';
    const excerpt = typeof b.excerpt === 'string' ? b.excerpt.trim() : '';
    const body = typeof b.body === 'string' ? b.body.trim() : '';
    const pullQuote = typeof b.pullQuote === 'string' ? b.pullQuote.trim() : '';
    const category = (typeof b.category === 'string' ? b.category : 'Berita') as PublicationCategory;
    const tone = (
      b.tone === 'reflektif' || b.tone === 'akademik' || b.tone === 'gerakan'
        ? b.tone
        : 'inspiratif'
    ) as MotivationTone;

    const fallbackItems = generateSmartMotivations(
      {
        id: 'preview',
        title: title || 'Artikel WACANA',
        category,
        excerpt,
        body,
        pullQuote,
      },
      tone
    );

    if (!geminiClient || (title.length < 4 && body.length < 20)) {
      res.json({ ok: true, motivations: fallbackItems, provider: 'fallback' });
      return;
    }

    try {
      const prompt = [
        'Anda adalah editor redaksi portal jurnalistik pelajar WACANA PAC IPNU-IPPNU Kecamatan Patrol.',
        `Buat tepat 5 kalimat motivasi membaca dalam bahasa Indonesia yang indah, inspiratif, bernas, tidak klise, dan sangat relevan dengan isi artikel berikut.`,
        `Gaya bahasa: ${tone}.`,
        `Kategori: ${category}`,
        `Judul: ${title}`,
        `Ringkasan: ${excerpt}`,
        `Isi artikel: ${body.slice(0, 2200)}`,
        'Aturan progres:',
        '- milestone 20: Motivasi pembuka yang berkaitan dengan topik artikel.',
        '- milestone 40: Motivasi yang memperkuat pemahaman pembaca.',
        '- milestone 60: Pesan reflektif sesuai inti pembahasan.',
        '- milestone 80: Motivasi untuk menerapkan nilai atau gagasan artikel.',
        '- milestone 100: Pesan refleksi penutup yang merangkum nilai utama artikel.',
        'Setiap motivasi maksimal 240 karakter dan tidak boleh berulang.',
      ].join('\n');

      const response = await geminiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    milestone: { type: Type.INTEGER },
                    text: { type: Type.STRING },
                  },
                  required: ['milestone', 'text'],
                },
              },
            },
            required: ['items'],
          },
        },
      });

      const rawJson = response.text ? JSON.parse(response.text) : null;
      const aiItems = sanitizeMotivationList(
        Array.isArray(rawJson?.items)
          ? rawJson.items.map((item: { milestone?: number; text?: string }) => ({
              ...item,
              source: 'ai',
            }))
          : [],
        'mot-ai'
      );

      if (aiItems.length === 5) {
        res.json({ ok: true, motivations: aiItems, provider: 'ai' });
        return;
      }
      res.json({ ok: true, motivations: fallbackItems, provider: 'fallback' });
    } catch {
      res.json({ ok: true, motivations: fallbackItems, provider: 'fallback' });
    }
  });

  app.delete(
    '/api/content/publications/:id',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const store = getStore();
      const target = store.publications.find((p) => p.id === req.params.id);
      if (!target) {
        res.status(404).json({ ok: false, error: 'Publikasi tidak ditemukan.' });
        return;
      }
      store.publications = store.publications.filter((p) => p.id !== req.params.id);
      appendAudit(store, req.adminPayload?.name || 'Admin', 'PUBLICATION_DELETE', target.title, 'Publikasi dihapus.');
      await saveStoreAsync(store);
      broadcastAnalyticsUpdate();
      res.json({ ok: true });
    })
  );

  // Leaders CRUD
  app.post(
    '/api/content/leaders',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const b = req.body ?? {};
      if (typeof b.name !== 'string' || b.name.trim().length < 2) {
        res.status(400).json({ ok: false, error: 'Nama pengurus wajib diisi.' });
        return;
      }
      const store = getStore();
      const words = b.name.trim().split(/\s+/);
      const autoInitials = words.slice(0, 2).map((w: string) => w[0]?.toUpperCase() || '').join('') || 'PN';
      const item: Leader = {
        id: `ld-${crypto.randomUUID().slice(0, 8)}`,
        name: b.name.trim(),
        role: typeof b.role === 'string' ? b.role.trim() : 'Pengurus PAC',
        affiliation: typeof b.affiliation === 'string' ? b.affiliation.trim() : 'PAC',
        bidang: typeof b.bidang === 'string' ? b.bidang.trim() : 'Umum',
        bio: typeof b.bio === 'string' ? b.bio.trim() : '',
        initials: typeof b.initials === 'string' && b.initials.trim() ? b.initials.trim().slice(0, 3).toUpperCase() : autoInitials,
        period: typeof b.period === 'string' ? b.period.trim() : '2025-2026',
        archived: false,
        isPrimaryOwner: Boolean(b.isPrimaryOwner),
        order: store.leaders.length + 1,
      };
      store.leaders = [...store.leaders, item];
      appendAudit(store, req.adminPayload?.name || 'Admin', 'LEADER_CREATE', item.name, item.role);
      await saveStoreAsync(store);
      res.status(201).json({ ok: true, item });
    })
  );

  app.put(
    '/api/content/leaders/:id',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const store = getStore();
      const idx = store.leaders.findIndex((l) => l.id === req.params.id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: 'Pengurus tidak ditemukan.' });
        return;
      }
      const prev = store.leaders[idx];
      const b = req.body ?? {};
      const nextName = typeof b.name === 'string' && b.name.trim() ? b.name.trim().slice(0, 140) : prev.name;
      const autoInitials =
        nextName
          .split(/\s+/)
          .slice(0, 2)
          .map((w: string) => w[0]?.toUpperCase() || '')
          .join('') || prev.initials;

      const updated: Leader = {
        ...prev,
        name: nextName,
        role: typeof b.role === 'string' ? b.role.trim().slice(0, 140) : prev.role,
        affiliation: typeof b.affiliation === 'string' ? b.affiliation.trim().slice(0, 100) : prev.affiliation,
        bidang: typeof b.bidang === 'string' ? b.bidang.trim().slice(0, 120) : prev.bidang,
        bio: typeof b.bio === 'string' ? b.bio.trim().slice(0, 800) : prev.bio,
        initials:
          typeof b.initials === 'string' && b.initials.trim()
            ? b.initials.trim().slice(0, 3).toUpperCase()
            : typeof b.name === 'string' && b.name.trim() && b.name.trim() !== prev.name
              ? autoInitials
              : prev.initials,
        period: typeof b.period === 'string' ? b.period.trim().slice(0, 40) : prev.period,
        archived: typeof b.archived === 'boolean' ? b.archived : prev.archived,
        isPrimaryOwner: typeof b.isPrimaryOwner === 'boolean' ? b.isPrimaryOwner : prev.isPrimaryOwner,
        order: typeof b.order === 'number' && Number.isFinite(b.order) ? b.order : prev.order,
      };
      store.leaders[idx] = updated;
      appendAudit(
        store,
        req.adminPayload?.name || 'Admin',
        'LEADER_UPDATE',
        updated.name,
        `${updated.role} · ${updated.archived ? 'Diarsipkan' : 'Aktif'}`
      );
      await saveStoreAsync(store);
      res.json({ ok: true, item: updated });
    })
  );

  app.delete(
    '/api/content/leaders/:id',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const store = getStore();
      const target = store.leaders.find((l) => l.id === req.params.id);
      if (!target) {
        res.status(404).json({ ok: false, error: 'Pengurus tidak ditemukan.' });
        return;
      }
      store.leaders = store.leaders.filter((l) => l.id !== req.params.id);
      appendAudit(store, req.adminPayload?.name || 'Admin', 'LEADER_DELETE', target.name, 'Dihapus dari struktur.');
      await saveStoreAsync(store);
      res.json({ ok: true });
    })
  );

  // Agenda CRUD
  app.post(
    '/api/content/agenda',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const b = req.body ?? {};
      if (typeof b.title !== 'string' || b.title.trim().length < 3) {
        res.status(400).json({ ok: false, error: 'Judul agenda wajib diisi.' });
        return;
      }
      const store = getStore();
      const item: AgendaItem = {
        id: `ag-${crypto.randomUUID().slice(0, 8)}`,
        title: b.title.trim(),
        date: typeof b.date === 'string' ? b.date.trim() : '25 Januari 2026',
        day: typeof b.day === 'string' ? b.day.trim() : '25',
        month: typeof b.month === 'string' ? b.month.trim().toUpperCase() : 'JAN',
        time: typeof b.time === 'string' ? b.time.trim() : '09.00 - Selesai',
        location: typeof b.location === 'string' ? b.location.trim() : 'MWC NU Patrol',
        type: typeof b.type === 'string' ? b.type.trim() : 'Kegiatan',
        status: b.status === 'open' || b.status === 'completed' ? b.status : 'upcoming',
        description: typeof b.description === 'string' ? b.description.trim() : '',
        requirements: Array.isArray(b.requirements) ? b.requirements : [],
        registrationUrl: (() => {
          const raw = typeof b.registrationUrl === 'string' ? b.registrationUrl.trim() : '';
          if (!raw) return store.settings.portalPendaftaranUrl;
          const safe = sanitizeSafeUrl(raw);
          return safe === '#' && raw !== '#' ? store.settings.portalPendaftaranUrl : safe;
        })(),
        order: store.agendas.length + 1,
      };
      store.agendas = [...store.agendas, item];
      appendAudit(store, req.adminPayload?.name || 'Admin', 'AGENDA_CREATE', item.title, item.date);
      await saveStoreAsync(store);
      res.status(201).json({ ok: true, item });
    })
  );

  app.put(
    '/api/content/agenda/:id',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const store = getStore();
      const idx = store.agendas.findIndex((a) => a.id === req.params.id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: 'Agenda tidak ditemukan.' });
        return;
      }
      const prev = store.agendas[idx];
      const b = req.body ?? {};
      const cleanRequirements = Array.isArray(b.requirements)
        ? b.requirements
            .filter((r: unknown): r is string => typeof r === 'string' && r.trim().length > 0)
            .map((r: string) => r.trim().slice(0, 180))
        : prev.requirements;

      const updated: AgendaItem = {
        ...prev,
        title: typeof b.title === 'string' && b.title.trim() ? b.title.trim().slice(0, 180) : prev.title,
        date: typeof b.date === 'string' ? b.date.trim().slice(0, 80) : prev.date,
        day: typeof b.day === 'string' ? b.day.trim().slice(0, 10) : prev.day,
        month: typeof b.month === 'string' ? b.month.trim().slice(0, 12).toUpperCase() : prev.month,
        time: typeof b.time === 'string' ? b.time.trim().slice(0, 60) : prev.time,
        location: typeof b.location === 'string' ? b.location.trim().slice(0, 160) : prev.location,
        type: typeof b.type === 'string' ? b.type.trim().slice(0, 60) : prev.type,
        status: b.status === 'open' || b.status === 'upcoming' || b.status === 'completed' ? b.status : prev.status,
        description: typeof b.description === 'string' ? b.description.trim().slice(0, 1200) : prev.description,
        requirements: cleanRequirements,
        registrationUrl:
          typeof b.registrationUrl === 'string' && b.registrationUrl.trim()
            ? (() => {
                const safe = sanitizeSafeUrl(b.registrationUrl.trim());
                return safe === '#' && b.registrationUrl.trim() !== '#'
                  ? prev.registrationUrl || store.settings.portalPendaftaranUrl
                  : safe;
              })()
            : prev.registrationUrl,
      };
      store.agendas[idx] = updated;
      appendAudit(store, req.adminPayload?.name || 'Admin', 'AGENDA_UPDATE', updated.title, `Status: ${updated.status}`);
      await saveStoreAsync(store);
      res.json({ ok: true, item: updated });
    })
  );

  app.delete(
    '/api/content/agenda/:id',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const store = getStore();
      const target = store.agendas.find((a) => a.id === req.params.id);
      if (!target) {
        res.status(404).json({ ok: false, error: 'Agenda tidak ditemukan.' });
        return;
      }
      store.agendas = store.agendas.filter((a) => a.id !== req.params.id);
      appendAudit(store, req.adminPayload?.name || 'Admin', 'AGENDA_DELETE', target.title, 'Agenda dihapus.');
      await saveStoreAsync(store);
      res.json({ ok: true });
    })
  );

  // Ticker CRUD
  app.post(
    '/api/content/ticker',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const b = req.body ?? {};
      if (typeof b.text !== 'string' || b.text.trim().length < 5) {
        res.status(400).json({ ok: false, error: 'Teks siaran minimal 5 karakter.' });
        return;
      }
      const store = getStore();
      const item: TickerItem = {
        id: `tk-${crypto.randomUUID().slice(0, 8)}`,
        text: b.text.trim(),
        link: typeof b.link === 'string' && b.link.trim() ? b.link.trim() : '#agenda',
        category: typeof b.category === 'string' && b.category.trim() ? b.category.trim() : 'Pengumuman',
        priority: typeof b.priority === 'number' ? b.priority : 75,
        active: b.active !== false,
        order: store.ticker.length + 1,
      };
      store.ticker = [item, ...store.ticker];
      appendAudit(store, req.adminPayload?.name || 'Admin', 'TICKER_CREATE', item.category, item.text.slice(0, 60));
      await saveStoreAsync(store);
      res.status(201).json({ ok: true, item });
    })
  );

  app.put(
    '/api/content/ticker/:id',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const store = getStore();
      const idx = store.ticker.findIndex((t) => t.id === req.params.id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: 'Item siaran tidak ditemukan.' });
        return;
      }
      const prev = store.ticker[idx];
      const b = req.body ?? {};
      const updated: TickerItem = {
        ...prev,
        text: typeof b.text === 'string' && b.text.trim() ? b.text.trim() : prev.text,
        link: typeof b.link === 'string' ? b.link.trim() : prev.link,
        category: typeof b.category === 'string' ? b.category.trim() : prev.category,
        priority: typeof b.priority === 'number' ? b.priority : prev.priority,
        active: typeof b.active === 'boolean' ? b.active : prev.active,
      };
      store.ticker[idx] = updated;
      appendAudit(store, req.adminPayload?.name || 'Admin', 'TICKER_UPDATE', updated.category, updated.active ? 'Aktif' : 'Nonaktif');
      await saveStoreAsync(store);
      res.json({ ok: true, item: updated });
    })
  );

  app.delete(
    '/api/content/ticker/:id',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const store = getStore();
      const target = store.ticker.find((t) => t.id === req.params.id);
      if (!target) {
        res.status(404).json({ ok: false, error: 'Item siaran tidak ditemukan.' });
        return;
      }
      store.ticker = store.ticker.filter((t) => t.id !== req.params.id);
      appendAudit(store, req.adminPayload?.name || 'Admin', 'TICKER_DELETE', target.category, 'Siaran dihapus.');
      await saveStoreAsync(store);
      res.json({ ok: true });
    })
  );

  // Admin Aspirasi management
  app.put(
    '/api/aspirasi/:id',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const store = getStore();
      const idx = store.aspirasi.findIndex((a) => a.id === req.params.id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: 'Aspirasi tidak ditemukan.' });
        return;
      }
      const prev = store.aspirasi[idx];
      const b = req.body ?? {};
      const allowedStatuses: AspirasiStatus[] = ['Diterima', 'Ditinjau', 'Ditindaklanjuti', 'Selesai'];
      const nextStatus: AspirasiStatus = allowedStatuses.includes(b.status) ? b.status : prev.status;
      const updated: AspirasiItem = {
        ...prev,
        status: nextStatus,
        adminNote: typeof b.adminNote === 'string' ? b.adminNote.trim() : prev.adminNote,
        updatedAt: new Date().toISOString(),
      };
      store.aspirasi[idx] = updated;
      appendAudit(store, req.adminPayload?.name || 'Admin', 'ASPIRASI_UPDATE', updated.trackingCode, `Status: ${updated.status}`);
      await saveStoreAsync(store);
      broadcastAspirasiEvent('aspirasi:updated', updated);
      res.json({ ok: true, item: updated });
    })
  );

  app.delete(
    '/api/aspirasi/:id',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const store = getStore();
      const target = store.aspirasi.find((a) => a.id === req.params.id);
      if (!target) {
        res.status(404).json({ ok: false, error: 'Aspirasi tidak ditemukan.' });
        return;
      }
      store.aspirasi = store.aspirasi.filter((a) => a.id !== req.params.id);
      appendAudit(store, req.adminPayload?.name || 'Admin', 'ASPIRASI_DELETE', target.trackingCode, `Kategori: ${target.category}`);
      await saveStoreAsync(store);
      if (aspirasiSubscribers.size > 0) {
        const snapshotPayload = JSON.stringify(getAspirasiSnapshotPayload());
        for (const clientRes of aspirasiSubscribers) {
          try {
            clientRes.write(`event: snapshot\ndata: ${snapshotPayload}\n\n`);
          } catch {
            aspirasiSubscribers.delete(clientRes);
          }
        }
      }
      res.json({ ok: true });
    })
  );

  // Settings (Identity & Appearance)
  app.put(
    '/api/content/settings',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const store = getStore();
      const b = req.body ?? {};
      const sanitizedEntries = Object.entries(b)
        .filter(([key, val]) => key in store.settings && typeof val === 'string')
        .map(([key, val]) => {
          const str = (val as string).trim();
          if (key === 'portalSopatraUrl' || key === 'portalPendaftaranUrl') {
            const safe = sanitizeSafeUrl(str);
            const fallback = store.settings[key as keyof typeof store.settings];
            return [key, safe === '#' && str !== '#' ? fallback : safe];
          }
          return [key, str];
        });

      store.settings = {
        ...store.settings,
        ...Object.fromEntries(sanitizedEntries),
      };
      appendAudit(store, req.adminPayload?.name || 'Admin', 'SETTINGS_UPDATE', 'Identitas & Tema', 'Pengaturan situs disimpan.');
      await saveStoreAsync(store);
      res.json({ ok: true, settings: store.settings });
    })
  );

  // Editorial Blocks
  app.put(
    '/api/content/blocks',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const store = getStore();
      const incoming = req.body?.blocks;
      if (!incoming || typeof incoming !== 'object') {
        res.status(400).json({ ok: false, error: 'Format blok editorial tidak valid.' });
        return;
      }
      for (const [key, val] of Object.entries(incoming as Record<string, string>)) {
        if (store.blocks[key] && typeof val === 'string') {
          store.blocks[key] = { ...store.blocks[key], value: val };
        }
      }
      appendAudit(store, req.adminPayload?.name || 'Admin', 'BLOCKS_UPDATE', 'Konten Editorial', 'Blok editorial diperbarui.');
      await saveStoreAsync(store);
      res.json({ ok: true, blocks: store.blocks });
    })
  );

  // Knowledge Repositories & Entries CRUD
  app.put(
    '/api/content/repositories/:id',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const store = getStore();
      const idx = store.repositories.findIndex((r) => r.id === req.params.id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: 'Repositori tidak ditemukan.' });
        return;
      }
      const prev = store.repositories[idx];
      const b = req.body ?? {};
      const updated = {
        ...prev,
        title: typeof b.title === 'string' && b.title.trim() ? b.title.trim().slice(0, 140) : prev.title,
        number: typeof b.number === 'string' && b.number.trim() ? b.number.trim().slice(0, 12) : prev.number,
        description:
          typeof b.description === 'string' ? b.description.trim().slice(0, 600) : prev.description,
        updatedLabel:
          typeof b.updatedLabel === 'string' && b.updatedLabel.trim()
            ? b.updatedLabel.trim().slice(0, 60)
            : prev.updatedLabel,
        totalEntries:
          typeof b.totalEntries === 'number' && Number.isFinite(b.totalEntries) && b.totalEntries >= 0
            ? Math.floor(b.totalEntries)
            : prev.totalEntries,
      };
      store.repositories[idx] = updated;
      appendAudit(store, req.adminPayload?.name || 'Admin', 'REPO_UPDATE', updated.title, `Nomor: ${updated.number}`);
      await saveStoreAsync(store);
      res.json({ ok: true, item: updated });
    })
  );

  app.post(
    '/api/content/repositories/:repoId/entries',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const store = getStore();
      const idx = store.repositories.findIndex((r) => r.id === req.params.repoId);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: 'Repositori tidak ditemukan.' });
        return;
      }
      const b = req.body ?? {};
      if (typeof b.title !== 'string' || b.title.trim().length < 3 || typeof b.content !== 'string' || b.content.trim().length < 10) {
        res.status(400).json({ ok: false, error: 'Judul dan isi dokumen pengetahuan wajib diisi.' });
        return;
      }
      const repo = store.repositories[idx];
      const newEntry: KnowledgeEntry = {
        id: `ke-${crypto.randomUUID().slice(0, 8)}`,
        code:
          typeof b.code === 'string' && b.code.trim()
            ? b.code.trim().slice(0, 32).toUpperCase()
            : `DOC-${repo.number}-${String(repo.entries.length + 1).padStart(2, '0')}`,
        title: b.title.trim().slice(0, 180),
        summary: typeof b.summary === 'string' ? b.summary.trim().slice(0, 320) : '',
        content: b.content.trim().slice(0, 5000),
        author:
          typeof b.author === 'string' && b.author.trim()
            ? b.author.trim().slice(0, 120)
            : req.adminPayload?.name || 'Tim Redaksi WACANA',
        updatedAt:
          typeof b.updatedAt === 'string' && b.updatedAt.trim()
            ? b.updatedAt.trim().slice(0, 40)
            : new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
      };
      const nextEntries = [newEntry, ...repo.entries];
      store.repositories[idx] = {
        ...repo,
        entries: nextEntries,
        totalEntries: Math.max(repo.totalEntries + 1, nextEntries.length),
        updatedLabel: 'Diperbarui hari ini',
      };
      appendAudit(store, req.adminPayload?.name || 'Admin', 'REPO_ENTRY_CREATE', newEntry.title, `Repositori: ${repo.title}`);
      await saveStoreAsync(store);
      res.status(201).json({ ok: true, item: newEntry, repository: store.repositories[idx] });
    })
  );

  app.put(
    '/api/content/repositories/:repoId/entries/:entryId',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const store = getStore();
      const repoIdx = store.repositories.findIndex((r) => r.id === req.params.repoId);
      if (repoIdx === -1) {
        res.status(404).json({ ok: false, error: 'Repositori tidak ditemukan.' });
        return;
      }
      const repo = store.repositories[repoIdx];
      const entryIdx = repo.entries.findIndex((e) => e.id === req.params.entryId);
      if (entryIdx === -1) {
        res.status(404).json({ ok: false, error: 'Dokumen pengetahuan tidak ditemukan.' });
        return;
      }
      const prev = repo.entries[entryIdx];
      const b = req.body ?? {};
      const updated: KnowledgeEntry = {
        ...prev,
        code: typeof b.code === 'string' && b.code.trim() ? b.code.trim().slice(0, 32).toUpperCase() : prev.code,
        title: typeof b.title === 'string' && b.title.trim() ? b.title.trim().slice(0, 180) : prev.title,
        summary: typeof b.summary === 'string' ? b.summary.trim().slice(0, 320) : prev.summary,
        content: typeof b.content === 'string' && b.content.trim() ? b.content.trim().slice(0, 5000) : prev.content,
        author: typeof b.author === 'string' && b.author.trim() ? b.author.trim().slice(0, 120) : prev.author,
        updatedAt:
          typeof b.updatedAt === 'string' && b.updatedAt.trim()
            ? b.updatedAt.trim().slice(0, 40)
            : new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
      };
      const nextEntries = [...repo.entries];
      nextEntries[entryIdx] = updated;
      store.repositories[repoIdx] = { ...repo, entries: nextEntries };
      appendAudit(store, req.adminPayload?.name || 'Admin', 'REPO_ENTRY_UPDATE', updated.title, `Repositori: ${repo.title}`);
      await saveStoreAsync(store);
      res.json({ ok: true, item: updated, repository: store.repositories[repoIdx] });
    })
  );

  app.delete(
    '/api/content/repositories/:repoId/entries/:entryId',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const store = getStore();
      const repoIdx = store.repositories.findIndex((r) => r.id === req.params.repoId);
      if (repoIdx === -1) {
        res.status(404).json({ ok: false, error: 'Repositori tidak ditemukan.' });
        return;
      }
      const repo = store.repositories[repoIdx];
      const target = repo.entries.find((e) => e.id === req.params.entryId);
      if (!target) {
        res.status(404).json({ ok: false, error: 'Dokumen pengetahuan tidak ditemukan.' });
        return;
      }
      const nextEntries = repo.entries.filter((e) => e.id !== req.params.entryId);
      store.repositories[repoIdx] = {
        ...repo,
        entries: nextEntries,
        totalEntries: Math.max(nextEntries.length, repo.totalEntries - 1),
      };
      appendAudit(store, req.adminPayload?.name || 'Admin', 'REPO_ENTRY_DELETE', target.title, `Repositori: ${repo.title}`);
      await saveStoreAsync(store);
      res.json({ ok: true, repository: store.repositories[repoIdx] });
    })
  );

  // Admin Credentials Vault (strictly behind requireAdmin, never exposed publicly)
  app.get('/api/vault', requireAdmin, (_req, res) => {
    const store = getStore();
    const items = sortVaultEntries(
      store.vault.map((entry) => ({
        ...entry,
        password: decryptVaultSecret(entry.password),
      }))
    );
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, items });
  });

  app.post(
    '/api/vault',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const validated = validateVaultInput(req.body);
      if (!validated.ok) {
        res.status(400).json({ ok: false, error: validated.error });
        return;
      }

      const now = new Date().toISOString();
      const storedEntry: AdminVaultEntry = {
        id: `vlt-${crypto.randomUUID().slice(0, 8)}`,
        label: validated.data.label,
        category: validated.data.category,
        email: validated.data.email,
        phone: validated.data.phone,
        username: validated.data.username,
        password: encryptVaultSecret(validated.data.password),
        notes: validated.data.notes,
        createdAt: now,
        updatedAt: now,
      };

      const store = getStore();
      store.vault = [storedEntry, ...store.vault];
      appendAudit(
        store,
        req.adminPayload?.name || 'Admin',
        'VAULT_CREATE',
        storedEntry.label,
        `Catatan akun (${storedEntry.category}) disimpan di brankas admin.`
      );
      await saveStoreAsync(store);

      res.setHeader('Cache-Control', 'no-store');
      res.status(201).json({
        ok: true,
        item: {
          ...storedEntry,
          password: validated.data.password,
        },
      });
    })
  );

  app.put(
    '/api/vault/:id',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const store = getStore();
      const idx = store.vault.findIndex((item) => item.id === req.params.id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: 'Catatan akun tidak ditemukan.' });
        return;
      }

      const validated = validateVaultInput(req.body);
      if (!validated.ok) {
        res.status(400).json({ ok: false, error: validated.error });
        return;
      }

      const prev = store.vault[idx];
      const updatedStored: AdminVaultEntry = {
        ...prev,
        label: validated.data.label,
        category: validated.data.category,
        email: validated.data.email,
        phone: validated.data.phone,
        username: validated.data.username,
        password: encryptVaultSecret(validated.data.password),
        notes: validated.data.notes,
        updatedAt: new Date().toISOString(),
      };
      store.vault[idx] = updatedStored;
      appendAudit(
        store,
        req.adminPayload?.name || 'Admin',
        'VAULT_UPDATE',
        updatedStored.label,
        `Catatan akun (${updatedStored.category}) diperbarui di brankas admin.`
      );
      await saveStoreAsync(store);

      res.setHeader('Cache-Control', 'no-store');
      res.json({
        ok: true,
        item: {
          ...updatedStored,
          password: validated.data.password,
        },
      });
    })
  );

  app.delete(
    '/api/vault/:id',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const store = getStore();
      const target = store.vault.find((item) => item.id === req.params.id);
      if (!target) {
        res.status(404).json({ ok: false, error: 'Catatan akun tidak ditemukan.' });
        return;
      }

      store.vault = store.vault.filter((item) => item.id !== req.params.id);
      appendAudit(
        store,
        req.adminPayload?.name || 'Admin',
        'VAULT_DELETE',
        target.label,
        'Catatan akun dihapus dari brankas admin.'
      );
      await saveStoreAsync(store);

      res.setHeader('Cache-Control', 'no-store');
      res.json({ ok: true });
    })
  );

  // Always return JSON for unmatched /api/* routes instead of plain text or HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ ok: false, error: 'Endpoint API tidak ditemukan.' });
  });

  app.use(
    (err: unknown, req: express.Request, res: express.Response, _next: express.NextFunction) => {
      console.error('[wacana-api] Unhandled route error:', err);
      if (err instanceof UpstashSessionError) {
        res.status(err.statusCode).json({
          ok: false,
          code: err.code,
          error: err.message,
        });
        return;
      }
      const errObj = err as { type?: string; status?: number; statusCode?: number };
      if (errObj?.type === 'entity.too.large' || errObj?.status === 413) {
        res.status(413).json({
          ok: false,
          error: 'Ukuran berkas atau permintaan terlalu besar (maksimal 5 MB).',
        });
        return;
      }
      if (errObj?.type === 'entity.parse.failed' || errObj?.status === 400) {
        res.status(400).json({
          ok: false,
          error: 'Format data JSON tidak valid.',
        });
        return;
      }
      if (req.path.startsWith('/api')) {
        res.status(500).json({ ok: false, error: 'Terjadi kesalahan internal pada server.' });
        return;
      }
      res.status(500).send('Internal Server Error');
    }
  );

  return app;
}
