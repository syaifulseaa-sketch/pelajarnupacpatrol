import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import type { Request } from 'express';
import { createApiApp } from './app.ts';
import {
  buildRobotsTxt,
  buildSitemapXml,
  escapeXml,
  resolvePublicOrigin,
  sanitizeHostHeader,
} from './domain-seo.ts';
import type { Publication } from '../src/types/wacana.ts';

function fakeReq(headers: Record<string, string>, secure = false): Request {
  return { headers, secure } as unknown as Request;
}

test('sanitizeHostHeader accepts clean domains and rejects injection attempts', () => {
  assert.equal(sanitizeHostHeader('wacanapatrol.or.id'), 'wacanapatrol.or.id');
  assert.equal(sanitizeHostHeader('Wacana.Example.com, proxy.internal'), 'wacana.example.com');
  assert.equal(sanitizeHostHeader('localhost:3000'), 'localhost:3000');
  assert.equal(sanitizeHostHeader('evil.com/path?x=1'), null);
  assert.equal(sanitizeHostHeader('evil.com<script>'), null);
  assert.equal(sanitizeHostHeader('..evil.com'), null);
});

test('resolvePublicOrigin prioritizes x-forwarded-host and uses https for custom domains', () => {
  const origin = resolvePublicOrigin(
    fakeReq({
      'x-forwarded-host': 'portal.pacpatrol.or.id',
      'x-forwarded-proto': 'https',
      host: 'internal-vercel.vercel.app',
    })
  );
  assert.equal(origin, 'https://portal.pacpatrol.or.id');

  const localOrigin = resolvePublicOrigin(fakeReq({ host: 'localhost:3000' }));
  assert.equal(localOrigin, 'http://localhost:3000');
});

test('escapeXml escapes special XML characters', () => {
  assert.equal(escapeXml('a&b<c>"d"\'e\''), 'a&amp;b&lt;c&gt;&quot;d&quot;&apos;e&apos;');
});

test('buildRobotsTxt & buildSitemapXml output valid domain-aware SEO files', () => {
  const robots = buildRobotsTxt('https://pacpatrol.or.id/');
  assert.match(robots, /Sitemap: https:\/\/pacpatrol\.or\.id\/sitemap\.xml/);

  const pubs: Publication[] = [
    {
      id: 'pub-1',
      slug: 'pelantikan-pac-patrol',
      kicker: 'Berita',
      title: 'Pelantikan PAC Patrol',
      excerpt: 'Ringkasan',
      body: 'Isi lengkap',
      pullQuote: '',
      authorName: 'Redaksi',
      authorRole: 'Tim',
      contributors: '',
      category: 'Berita',
      image: '/assets/aistudio/image_f87c1c7a.png',
      gallery: [],
      featured: true,
      status: 'PUBLISHED',
      publishedAt: '2026-11-28T10:00:00.000Z',
      order: 1,
    },
    {
      id: 'pub-2',
      slug: 'draft-internal',
      kicker: 'Opini',
      title: 'Draft Rahasia',
      excerpt: '',
      body: '',
      pullQuote: '',
      authorName: 'Redaksi',
      authorRole: 'Tim',
      contributors: '',
      category: 'Opini',
      image: '/assets/aistudio/image_f87c1c7a.png',
      gallery: [],
      featured: false,
      status: 'DRAFT',
      publishedAt: '2026-11-28T10:00:00.000Z',
      order: 2,
    },
  ];

  const xml = buildSitemapXml('https://pacpatrol.or.id', pubs);
  assert.match(xml, /<loc>https:\/\/pacpatrol\.or\.id\/<\/loc>/);
  assert.match(xml, /<loc>https:\/\/pacpatrol\.or\.id\/#publikasi-pelantikan-pac-patrol<\/loc>/);
  assert.doesNotMatch(xml, /draft-internal/);
});

test('Express app serves dynamic /robots.txt and /sitemap.xml using forwarded custom domain', async () => {
  const app = createApiApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));

  try {
    const addr = server.address();
    assert.ok(addr && typeof addr === 'object');
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    const robotsRes = await fetch(`${baseUrl}/robots.txt`, {
      headers: {
        'x-forwarded-host': 'wacanapatrol.my.id',
        'x-forwarded-proto': 'https',
      },
    });
    assert.equal(robotsRes.status, 200);
    assert.match(robotsRes.headers.get('content-type') || '', /text\/plain/);
    const robotsText = await robotsRes.text();
    assert.match(robotsText, /Sitemap: https:\/\/wacanapatrol\.my\.id\/sitemap\.xml/);

    const sitemapRes = await fetch(`${baseUrl}/sitemap.xml`, {
      headers: {
        'x-forwarded-host': 'wacanapatrol.my.id',
        'x-forwarded-proto': 'https',
      },
    });
    assert.equal(sitemapRes.status, 200);
    assert.match(sitemapRes.headers.get('content-type') || '', /application\/xml/);
    const sitemapText = await sitemapRes.text();
    assert.match(sitemapText, /<loc>https:\/\/wacanapatrol\.my\.id\/<\/loc>/);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
});
