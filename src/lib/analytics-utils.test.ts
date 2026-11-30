import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAnalyticsCsvReport,
  buildAnalyticsSummary,
  createDefaultAnalyticsState,
  escapeCsvCell,
  getAnalyticsCsvFilename,
  recordArticleRead,
  recordUniqueVisit,
} from './analytics-utils.ts';
import type { Publication } from '../types/wacana.ts';

function makePub(id: string, title: string, category: Publication['category'] = 'Berita'): Publication {
  return {
    id,
    slug: id,
    kicker: category,
    title,
    excerpt: 'Ringkasan',
    body: 'Isi artikel',
    authorName: 'Redaksi',
    authorRole: 'Editor',
    category,
    image: '/a.jpg',
    gallery: [],
    featured: false,
    status: 'PUBLISHED',
    publishedAt: '2025-11-20T00:00:00.000Z',
    order: 1,
  };
}

test('recordUniqueVisit deduplicates returning visitors while counting total page views', () => {
  const now = new Date('2026-11-26T10:00:00.000Z');
  let state = createDefaultAnalyticsState(now);

  const first = recordUniqueVisit(state, 'hash-visitor-a', now);
  state = first.state;
  assert.equal(first.isNewVisitor, true);
  assert.equal(state.totalUniqueVisitors, 1);
  assert.equal(state.totalPageViews, 1);

  const repeat = recordUniqueVisit(state, 'hash-visitor-a', now);
  state = repeat.state;
  assert.equal(repeat.isNewVisitor, false);
  assert.equal(state.totalUniqueVisitors, 1);
  assert.equal(state.totalPageViews, 2);

  const second = recordUniqueVisit(state, 'hash-visitor-b', now);
  state = second.state;
  assert.equal(second.isNewVisitor, true);
  assert.equal(state.totalUniqueVisitors, 2);
  assert.equal(state.totalPageViews, 3);
});

test('recordArticleRead and buildAnalyticsSummary rank most-read published articles descending', () => {
  const now = new Date('2026-11-26T10:00:00.000Z');
  const pubs = [
    makePub('pub-1', 'Berita Satu', 'Berita'),
    makePub('pub-2', 'Opini Unggulan', 'Opini'),
    { ...makePub('pub-draft', 'Draft Rahasia', 'Berita'), status: 'DRAFT' as const },
  ];

  let state = createDefaultAnalyticsState(now);
  state = recordUniqueVisit(state, 'v1', now).state;
  state = recordArticleRead(state, 'pub-1', now);
  state = recordArticleRead(state, 'pub-2', now);
  state = recordArticleRead(state, 'pub-2', now);
  state = recordArticleRead(state, 'pub-2', now);
  state = recordArticleRead(state, 'pub-draft', now);

  const summary = buildAnalyticsSummary(state, pubs, now, 5);
  assert.equal(summary.totalUniqueVisitors, 1);
  assert.equal(summary.todayUniqueVisitors, 1);
  assert.equal(summary.totalArticleReads, 4);
  assert.equal(summary.topArticles.length, 2);
  assert.equal(summary.topArticles[0].id, 'pub-2');
  assert.equal(summary.topArticles[0].reads, 3);
  assert.equal(summary.topArticles[0].sharePercent, 100);
  assert.equal(summary.topArticles[1].id, 'pub-1');
  assert.equal(summary.topArticles[1].reads, 1);
  assert.equal(summary.topArticles[1].sharePercent, 33);
  assert.equal(summary.recentTrend.length, 7);
  assert.equal(summary.recentTrend[6].uniqueVisitors, 1);
  assert.equal(summary.recentTrend[6].articleReads, 5);
});

test('escapeCsvCell handles commas, quotes, newlines, and spreadsheet formula prefixes', () => {
  assert.equal(escapeCsvCell('Judul "Khusus", Patrol'), '"Judul ""Khusus"", Patrol"');
  assert.equal(escapeCsvCell('=SUM(A1:A5)'), "'=SUM(A1:A5)");
  assert.equal(escapeCsvCell('+123'), "'+123");
  assert.equal(escapeCsvCell('-cmd|calc'), "'-cmd|calc");
  assert.equal(escapeCsvCell('@evil'), "'@evil");
});

test('buildAnalyticsCsvReport includes unique visitors, trend rows, and all articles ranked by reads', () => {
  const now = new Date('2026-11-26T10:00:00.000Z');
  const pubs = [
    makePub('pub-1', 'Berita Satu, Patrol', 'Berita'),
    makePub('pub-2', 'Opini Unggulan', 'Opini'),
    { ...makePub('pub-draft', 'Draft Internal', 'Berita'), status: 'DRAFT' as const },
  ];

  let state = createDefaultAnalyticsState(now);
  state = recordUniqueVisit(state, 'v1', now).state;
  state = recordUniqueVisit(state, 'v2', now).state;
  state = recordArticleRead(state, 'pub-2', now);
  state = recordArticleRead(state, 'pub-2', now);

  assert.equal(getAnalyticsCsvFilename(now), 'laporan-analitik-wacana-2026-11-26.csv');

  const csv = buildAnalyticsCsvReport(state, pubs, now);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('Total Kunjungan Unik,2\r\n'));
  assert.ok(csv.includes('Kunjungan Unik Hari Ini,2\r\n'));
  assert.ok(csv.includes('2026-11-26,26 Nov,2,2,2\r\n'));
  assert.ok(csv.includes('1,pub-2,Opini Unggulan,Opini,Redaksi,Editor,PUBLISHED,2025-11-20T00:00:00.000Z,2\r\n'));
  assert.ok(csv.includes('2,pub-1,"Berita Satu, Patrol",Berita,Redaksi,Editor,PUBLISHED,2025-11-20T00:00:00.000Z,0\r\n'));
  assert.ok(csv.includes('3,pub-draft,Draft Internal,Berita,Redaksi,Editor,DRAFT,2025-11-20T00:00:00.000Z,0\r\n'));
});

import { shouldRecordArticleRead } from './analytics-utils.ts';

test('shouldRecordArticleRead deduplicates repeated views in same session while isolating distinct articles and expired sessions', () => {
  const seen = new Map<string, number>();
  const t0 = 1_000_000;

  assert.equal(shouldRecordArticleRead(seen, 'pub-1', 'sess-a', t0, 60_000), true);
  assert.equal(shouldRecordArticleRead(seen, 'pub-1', 'sess-a', t0 + 10_000, 60_000), false);
  assert.equal(shouldRecordArticleRead(seen, 'pub-2', 'sess-a', t0 + 10_000, 60_000), true);
  assert.equal(shouldRecordArticleRead(seen, 'pub-1', 'sess-b', t0 + 10_000, 60_000), true);
  assert.equal(shouldRecordArticleRead(seen, 'pub-1', 'sess-a', t0 + 65_000, 60_000), true);
});

