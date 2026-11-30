import type {
  AnalyticsDailyPoint,
  AnalyticsState,
  AnalyticsSummary,
  Publication,
  TopArticleStat,
} from '../types/wacana.ts';

const MAX_RETAINED_VISITOR_HASHES = 5000;
const MAX_DAILY_BUCKET_DAYS = 30;

export function toDateKey(date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatShortDayLabel(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const monthIdx = Math.max(0, Math.min(11, Number(parts[1]) - 1));
  return `${Number(parts[2])} ${months[monthIdx]}`;
}

export function createDefaultAnalyticsState(now: Date = new Date()): AnalyticsState {
  return {
    visitorHashes: [],
    totalUniqueVisitors: 0,
    totalPageViews: 0,
    articleReads: {},
    dailyStats: {},
    lastEventAt: now.toISOString(),
  };
}

function pruneDailyStats(
  dailyStats: AnalyticsState['dailyStats'],
  keepDays: number
): AnalyticsState['dailyStats'] {
  const keys = Object.keys(dailyStats).sort();
  if (keys.length <= keepDays) return dailyStats;
  const trimmed: AnalyticsState['dailyStats'] = {};
  for (const key of keys.slice(-keepDays)) {
    trimmed[key] = dailyStats[key];
  }
  return trimmed;
}

export function recordUniqueVisit(
  prevState: AnalyticsState,
  visitorHash: string,
  now: Date = new Date()
): { state: AnalyticsState; isNewVisitor: boolean } {
  const cleanHash = visitorHash.trim();
  if (!cleanHash) {
    return { state: prevState, isNewVisitor: false };
  }

  const today = toDateKey(now);
  const existingHashes = prevState.visitorHashes || [];
  const isNewVisitor = !existingHashes.includes(cleanHash);

  const nextVisitorHashes = isNewVisitor
    ? [...existingHashes, cleanHash].slice(-MAX_RETAINED_VISITOR_HASHES)
    : existingHashes;

  const prevDaily = prevState.dailyStats?.[today] || {
    visitors: [],
    pageViews: 0,
    articleReads: 0,
  };
  const isNewToday = !prevDaily.visitors.includes(cleanHash);
  const nextDailyVisitors = isNewToday
    ? [...prevDaily.visitors, cleanHash].slice(-MAX_RETAINED_VISITOR_HASHES)
    : prevDaily.visitors;

  const nextDailyStats = pruneDailyStats(
    {
      ...(prevState.dailyStats || {}),
      [today]: {
        visitors: nextDailyVisitors,
        pageViews: prevDaily.pageViews + 1,
        articleReads: prevDaily.articleReads,
      },
    },
    MAX_DAILY_BUCKET_DAYS
  );

  return {
    isNewVisitor,
    state: {
      visitorHashes: nextVisitorHashes,
      totalUniqueVisitors: (prevState.totalUniqueVisitors || 0) + (isNewVisitor ? 1 : 0),
      totalPageViews: (prevState.totalPageViews || 0) + 1,
      articleReads: { ...(prevState.articleReads || {}) },
      dailyStats: nextDailyStats,
      lastEventAt: now.toISOString(),
    },
  };
}

export function recordArticleRead(
  prevState: AnalyticsState,
  publicationId: string,
  now: Date = new Date()
): AnalyticsState {
  const cleanId = publicationId.trim();
  if (!cleanId) return prevState;

  const today = toDateKey(now);
  const prevDaily = prevState.dailyStats?.[today] || {
    visitors: [],
    pageViews: 0,
    articleReads: 0,
  };

  const nextDailyStats = pruneDailyStats(
    {
      ...(prevState.dailyStats || {}),
      [today]: {
        ...prevDaily,
        articleReads: prevDaily.articleReads + 1,
      },
    },
    MAX_DAILY_BUCKET_DAYS
  );

  const prevReads = prevState.articleReads?.[cleanId] || 0;

  return {
    visitorHashes: prevState.visitorHashes || [],
    totalUniqueVisitors: prevState.totalUniqueVisitors || 0,
    totalPageViews: prevState.totalPageViews || 0,
    articleReads: {
      ...(prevState.articleReads || {}),
      [cleanId]: prevReads + 1,
    },
    dailyStats: nextDailyStats,
    lastEventAt: now.toISOString(),
  };
}

export function shouldRecordArticleRead(
  recentReadSessions: Map<string, number>,
  publicationId: string,
  sessionKey: string,
  nowMs: number = Date.now(),
  ttlMs: number = 1000 * 60 * 30
): boolean {
  const cleanPub = publicationId.trim();
  const cleanSession = sessionKey.trim();
  if (!cleanPub || !cleanSession) return true;

  // Prune expired entries periodically
  if (recentReadSessions.size > 2000) {
    for (const [key, expiresAt] of recentReadSessions.entries()) {
      if (expiresAt <= nowMs) {
        recentReadSessions.delete(key);
      }
    }
  }

  const compositeKey = `${cleanPub}::${cleanSession}`;
  const existingExpiry = recentReadSessions.get(compositeKey);
  if (typeof existingExpiry === 'number' && existingExpiry > nowMs) {
    return false;
  }
  recentReadSessions.set(compositeKey, nowMs + ttlMs);
  return true;
}

export function buildAnalyticsSummary(
  state: AnalyticsState,
  publications: Publication[],
  now: Date = new Date(),
  topLimit = 5
): AnalyticsSummary {
  const today = toDateKey(now);
  const todayBucket = state.dailyStats?.[today];
  const readsMap = state.articleReads || {};

  const publishedMap = new Map<string, Publication>();
  for (const pub of publications) {
    if (pub.status === 'PUBLISHED') {
      publishedMap.set(pub.id, pub);
    }
  }

  let totalArticleReads = 0;
  for (const [pubId, count] of Object.entries(readsMap)) {
    if (publishedMap.has(pubId) && typeof count === 'number' && count > 0) {
      totalArticleReads += count;
    }
  }

  const ranked = publications
    .filter((p) => p.status === 'PUBLISHED' && (readsMap[p.id] || 0) > 0)
    .map((p) => ({
      pub: p,
      reads: readsMap[p.id] || 0,
    }))
    .sort((a, b) => {
      if (b.reads !== a.reads) return b.reads - a.reads;
      return new Date(b.pub.publishedAt).getTime() - new Date(a.pub.publishedAt).getTime();
    })
    .slice(0, topLimit);

  const maxReads = ranked[0]?.reads || 0;
  const topArticles: TopArticleStat[] = ranked.map(({ pub, reads }) => ({
    id: pub.id,
    title: pub.title,
    category: pub.category,
    authorName: pub.authorName,
    publishedAt: pub.publishedAt,
    reads,
    sharePercent: maxReads > 0 ? Math.round((reads / maxReads) * 100) : 0,
  }));

  const recentTrend: AnalyticsDailyPoint[] = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - offset));
    const key = toDateKey(d);
    const bucket = state.dailyStats?.[key];
    recentTrend.push({
      date: key,
      label: formatShortDayLabel(key),
      uniqueVisitors: bucket ? bucket.visitors.length : 0,
      pageViews: bucket ? bucket.pageViews : 0,
      articleReads: bucket ? bucket.articleReads : 0,
    });
  }

  return {
    totalUniqueVisitors: state.totalUniqueVisitors || 0,
    todayUniqueVisitors: todayBucket ? todayBucket.visitors.length : 0,
    totalPageViews: state.totalPageViews || 0,
    totalArticleReads,
    topArticles,
    recentTrend,
    lastUpdatedAt: state.lastEventAt || now.toISOString(),
  };
}

export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const formulaUnsafe = /^[=+\-@\t\r]/.test(raw);
  const safe = formulaUnsafe ? `'${raw}` : raw;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function toCsvRow(cells: Array<string | number | boolean | null | undefined>): string {
  return cells.map((cell) => escapeCsvCell(cell)).join(',');
}

export function getAnalyticsCsvFilename(now: Date = new Date()): string {
  return `laporan-analitik-wacana-${toDateKey(now)}.csv`;
}

export function buildAnalyticsCsvReport(
  state: AnalyticsState,
  publications: Publication[],
  now: Date = new Date()
): string {
  const summary = buildAnalyticsSummary(state, publications, now, Math.max(1, publications.length));
  const readsMap = state.articleReads || {};
  const publishedCount = publications.filter((p) => p.status === 'PUBLISHED').length;

  const lines: string[] = [
    toCsvRow(['RINGKASAN ANALITIK PORTAL WACANA']),
    toCsvRow(['Metrik', 'Nilai']),
    toCsvRow(['Waktu Ekspor (UTC)', now.toISOString()]),
    toCsvRow(['Total Kunjungan Unik', summary.totalUniqueVisitors]),
    toCsvRow(['Kunjungan Unik Hari Ini', summary.todayUniqueVisitors]),
    toCsvRow(['Total Tayangan Portal', summary.totalPageViews]),
    toCsvRow(['Total Pembacaan Artikel Terbit', summary.totalArticleReads]),
    toCsvRow(['Publikasi Terbit', publishedCount]),
    toCsvRow(['Total Seluruh Publikasi', publications.length]),
    '',
    toCsvRow(['TREN KUNJUNGAN & PEMBACAAN HARIAN']),
    toCsvRow(['Tanggal', 'Label', 'Kunjungan Unik', 'Tayangan Portal', 'Pembacaan Artikel']),
  ];

  const trendByDate = new Map<string, AnalyticsDailyPoint>();
  for (const point of summary.recentTrend) {
    trendByDate.set(point.date, point);
  }
  for (const [dateKey, bucket] of Object.entries(state.dailyStats || {})) {
    if (!trendByDate.has(dateKey)) {
      trendByDate.set(dateKey, {
        date: dateKey,
        label: formatShortDayLabel(dateKey),
        uniqueVisitors: bucket.visitors.length,
        pageViews: bucket.pageViews,
        articleReads: bucket.articleReads,
      });
    }
  }
  const sortedDailyPoints = Array.from(trendByDate.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  for (const point of sortedDailyPoints) {
    lines.push(
      toCsvRow([
        point.date,
        point.label,
        point.uniqueVisitors,
        point.pageViews,
        point.articleReads,
      ])
    );
  }

  lines.push('');
  lines.push(toCsvRow(['DATA ARTIKEL & PUBLIKASI']));
  lines.push(
    toCsvRow([
      'Peringkat',
      'ID Artikel',
      'Judul',
      'Kategori',
      'Penulis',
      'Peran Penulis',
      'Status',
      'Tanggal Publikasi',
      'Jumlah Dibaca',
    ])
  );

  const sortedArticles = [...publications].sort((a, b) => {
    const readsA = readsMap[a.id] || 0;
    const readsB = readsMap[b.id] || 0;
    if (readsB !== readsA) return readsB - readsA;
    if (a.status !== b.status) return a.status === 'PUBLISHED' ? -1 : 1;
    return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
  });

  sortedArticles.forEach((pub, idx) => {
    lines.push(
      toCsvRow([
        idx + 1,
        pub.id,
        pub.title,
        pub.category,
        pub.authorName,
        pub.authorRole,
        pub.status,
        pub.publishedAt,
        readsMap[pub.id] || 0,
      ])
    );
  });

  return `\uFEFF${lines.join('\r\n')}\r\n`;
}
