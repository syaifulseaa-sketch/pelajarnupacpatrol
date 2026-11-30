import test from 'node:test';
import assert from 'node:assert/strict';
import {
  estimateReadingMinutes,
  formatIndonesianDate,
  generateTrackingCode,
  sanitizeSafeUrl,
  searchWacanaContent,
  slugifyTitle,
  validateNewPassword,
} from './wacana-utils.ts';
import type { Publication } from '../types/wacana.ts';

test('validateNewPassword rejects short, legacy exposed, and weak passwords', () => {
  assert.equal(validateNewPassword('abc123').valid, false);
  assert.equal(validateNewPassword('Wacana@Patrol2025').valid, false);
  assert.equal(validateNewPassword('wacana@patrol2025').valid, false);
  assert.equal(validateNewPassword('onlyletters').valid, false);
  assert.equal(validateNewPassword('PatrolMandiri#2026').valid, true);
});

test('sanitizeSafeUrl blocks javascript and data URIs while allowing https and anchors', () => {
  assert.equal(sanitizeSafeUrl('javascript:alert(1)'), '#');
  assert.equal(sanitizeSafeUrl('data:text/html,<script>'), '#');
  assert.equal(sanitizeSafeUrl('#agenda'), '#agenda');
  assert.equal(
    sanitizeSafeUrl('https://sipatrapacipnuippnupatrol2628.space-z.ai/'),
    'https://sipatrapacipnuippnupatrol2628.space-z.ai/'
  );
});

test('estimateReadingMinutes and slugifyTitle return expected values', () => {
  assert.equal(estimateReadingMinutes('satu dua tiga'), 1);
  assert.equal(estimateReadingMinutes(Array(380).fill('pelajar').join(' ')), 3);
  assert.equal(
    slugifyTitle('MAKESTA 2025: Muharrik Akhir & Kaderisasi!'),
    'makesta-2025-muharrik-akhir-kaderisasi'
  );
});

test('generateTrackingCode and formatIndonesianDate format deterministically', () => {
  const code = generateTrackingCode(42);
  assert.match(code, /^WAC-\d{4}-0042$/);
  assert.equal(formatIndonesianDate('2025-11-24T00:00:00.000Z').includes('Nov 2025'), true);
});

test('searchWacanaContent filters published items and hides drafts on public search', () => {
  const results = searchWacanaContent('MAKESTA', {
    publications: [
      {
        id: '1',
        slug: 'makesta-2025',
        kicker: 'Berita',
        title: 'MAKESTA 2025 Patrol',
        excerpt: 'Pembukaan kaderisasi',
        body: 'Isi lengkap artikel',
        authorName: 'Redaksi',
        authorRole: 'Editor',
        category: 'Berita',
        image: '/a.jpg',
        gallery: [],
        featured: false,
        status: 'PUBLISHED',
        publishedAt: '2025-11-16T00:00:00.000Z',
        order: 1,
      },
      {
        id: '2',
        slug: 'makesta-draft',
        kicker: 'Berita',
        title: 'MAKESTA Draft Rahasia',
        excerpt: 'Belum terbit',
        body: 'Draft',
        authorName: 'Redaksi',
        authorRole: 'Editor',
        category: 'Berita',
        image: '/a.jpg',
        gallery: [],
        featured: false,
        status: 'DRAFT',
        publishedAt: '2025-11-17T00:00:00.000Z',
        order: 2,
      },
    ],
    agendas: [],
    leaders: [],
    repositories: [],
    ticker: [],
  });

  assert.equal(results.publications.length, 1);
  assert.equal(results.publications[0].id, '1');
});

test('searchWacanaContent finds published Komunikasi items by category or keyword', () => {
  const results = searchWacanaContent('Komunikasi', {
    publications: [
      {
        id: 'pub-kom-1',
        slug: 'komunikasi-publik-pelajar',
        kicker: 'Bidang Komunikasi',
        title: 'Komunikasi Publik Pelajar',
        excerpt: 'Humas dan media ranting Patrol',
        body: 'Konten bidang komunikasi organisasi.',
        authorName: 'Ahmad Fadhilah',
        authorRole: 'Koordinator Bidang Komunikasi',
        category: 'Komunikasi',
        image: '/a.jpg',
        gallery: [],
        featured: true,
        status: 'PUBLISHED',
        publishedAt: '2025-11-25T00:00:00.000Z',
        order: 7,
      },
    ],
    agendas: [],
    leaders: [],
    repositories: [],
    ticker: [],
  });

  assert.equal(results.publications.length, 1);
  assert.equal(results.publications[0].category, 'Komunikasi');
});

import { parseImageDataUrl, sanitizeImageSource } from './wacana-utils.ts';

test('sanitizeImageSource allows safe relative and https/http image URLs while blocking dangerous schemes', () => {
  assert.equal(sanitizeImageSource('/uploads/photo-1.png'), '/uploads/photo-1.png');
  assert.equal(
    sanitizeImageSource('/src/assets/images/hero_featured_movement_1795689324443.jpg'),
    '/src/assets/images/hero_featured_movement_1795689324443.jpg'
  );
  assert.equal(sanitizeImageSource('https://example.com/foto.jpg'), 'https://example.com/foto.jpg');
  assert.equal(sanitizeImageSource('javascript:alert(1)', '/fallback.jpg'), '/fallback.jpg');
  assert.equal(sanitizeImageSource('data:text/html,<script>', ''), '');
  assert.equal(sanitizeImageSource('//evil.example.com/x.png', ''), '');
});

test('parseImageDataUrl accepts valid PNG/JPEG magic bytes and rejects SVG or spoofed payloads', () => {
  // Minimal valid 1x1 PNG header + bytes
  const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
  const pngB64 = Buffer.from(pngBytes).toString('base64');
  const parsedPng = parseImageDataUrl(`data:image/png;base64,${pngB64}`);
  assert.equal(parsedPng.ok, true);
  if (parsedPng.ok) {
    assert.equal(parsedPng.ext, 'png');
    assert.equal(parsedPng.bytes.length, pngBytes.length);
  }

  // Reject SVG XSS
  const svgRes = parseImageDataUrl('data:image/svg+xml;base64,PHN2Zy8+');
  assert.equal(svgRes.ok, false);

  // Reject spoofed MIME with wrong magic bytes
  const fakePng = Buffer.from('not a real png').toString('base64');
  const spoofedRes = parseImageDataUrl(`data:image/png;base64,${fakePng}`);
  assert.equal(spoofedRes.ok, false);
});

import {
  buildArticleShareUrl,
  buildShareCaption,
  buildShareLinks,
  detectImageOrientation,
  findPublicationByHash,
} from './wacana-utils.ts';

test('buildArticleShareUrl and buildShareLinks encode WhatsApp, Instagram, TikTok, and social URLs properly', () => {
  const url = buildArticleShareUrl('https://wacana.patrol.id/', 'makesta-2025-patrol');
  assert.equal(url, 'https://wacana.patrol.id/#publikasi-makesta-2025-patrol');

  const links = buildShareLinks({
    title: 'MAKESTA 2025 & Kaderisasi Pelajar',
    excerpt: 'Membentuk karakter pelajar berilmu dan berakhlak.',
    url,
  });

  assert.equal(links.url, url);
  assert.ok(links.whatsapp.startsWith('https://wa.me/?text='));
  assert.ok(decodeURIComponent(links.whatsapp).includes('MAKESTA 2025 & Kaderisasi Pelajar'));
  assert.ok(decodeURIComponent(links.whatsapp).includes(url));
  assert.ok(links.telegram.startsWith('https://t.me/share/url?url='));
  assert.ok(links.twitter.startsWith('https://twitter.com/intent/tweet?text='));
  assert.ok(links.facebook.startsWith('https://www.facebook.com/sharer/sharer.php?u='));
  assert.equal(links.instagram, 'https://www.instagram.com/');
  assert.equal(links.tiktok, 'https://www.tiktok.com/');
  assert.ok(links.caption.includes('MAKESTA 2025 & Kaderisasi Pelajar'));
  assert.ok(links.caption.includes('Membentuk karakter pelajar berilmu dan berakhlak.'));
  assert.ok(links.caption.includes(url));

  const customCaption = buildShareCaption({ title: 'Judul Uji', url });
  assert.ok(customCaption.includes('Judul Uji'));
  assert.ok(customCaption.includes(url));
});

test('detectImageOrientation distinguishes portrait, landscape, and square photos', () => {
  assert.equal(detectImageOrientation(800, 1200), 'portrait');
  assert.equal(detectImageOrientation(1080, 1920), 'portrait');
  assert.equal(detectImageOrientation(1600, 900), 'landscape');
  assert.equal(detectImageOrientation(1080, 1080), 'square');
  assert.equal(detectImageOrientation(0, 0), 'landscape');
});

test('findPublicationByHash matches publication by #publikasi-<slug> hash', () => {
  const pubs = [
    {
      id: '1',
      slug: 'makesta-2025',
      kicker: 'Berita',
      title: 'MAKESTA 2025',
      excerpt: '',
      body: '',
      authorName: 'Redaksi',
      authorRole: 'Editor',
      category: 'Berita' as const,
      image: '/a.jpg',
      gallery: [],
      featured: false,
      status: 'PUBLISHED' as const,
      publishedAt: '2025-11-16T00:00:00.000Z',
      order: 1,
    },
  ];
  assert.equal(findPublicationByHash(pubs, '#publikasi-makesta-2025')?.id, '1');
  assert.equal(findPublicationByHash(pubs, '#agenda'), null);
  assert.equal(findPublicationByHash(pubs, '#publikasi-tidak-ada'), null);
});

import {
  attachPublicationReadCounts,
  formatIndonesianLongDate,
  formatReadCount,
} from './wacana-utils.ts';

test('formatIndonesianLongDate and formatReadCount format upload dates and read counts properly', () => {
  assert.equal(formatIndonesianLongDate('2026-11-24T00:00:00.000Z').includes('November 2026'), true);
  assert.equal(formatReadCount(0), '0 dibaca');
  assert.equal(formatReadCount(undefined, 'long'), '0 kali dibaca');
  assert.equal(formatReadCount(142, 'short'), '142 dibaca');
  assert.equal(formatReadCount(142, 'long'), '142 kali dibaca');
  assert.equal(formatReadCount(1250, 'views').includes('kali dilihat'), true);
  assert.equal(formatReadCount(-5), '0 dibaca');
});

test('attachPublicationReadCounts maps server articleReads counts without mutating original objects', () => {
  const original: Publication[] = [
    {
      id: 'pub-1',
      slug: 'artikel-1',
      kicker: 'Berita',
      title: 'Artikel 1',
      excerpt: '',
      body: '',
      authorName: 'Redaksi',
      authorRole: 'Editor',
      category: 'Berita' as const,
      image: '/a.jpg',
      gallery: [],
      featured: false,
      status: 'PUBLISHED' as const,
      publishedAt: '2026-11-24T00:00:00.000Z',
      order: 1,
    },
  ];
  const enriched = attachPublicationReadCounts(original, { 'pub-1': 37 });
  assert.equal(enriched[0].readCount, 37);
  assert.equal(original[0].readCount, undefined);
});

import { parseArticleBodyBlocks } from './wacana-utils.ts';

test('parseArticleBodyBlocks structures paragraphs, subheadings, lists, and blockquotes cleanly', () => {
  const sample = [
    'Paragraf pembuka yang cukup panjang sebagai pengantar gagasan utama kader.',
    '',
    '## Arah Gerakan Pelajar',
    '',
    'Isi pembahasan pertama yang rapi.',
    '',
    '- Menguatkan budaya literasi',
    '- Memperluas ruang kaderisasi',
    '',
    '1. Tahap konsolidasi',
    '2. Tahap eksekusi program',
    '',
    '> Ilmu yang diamalkan akan menerangi langkah organisasi.',
    '',
    'Penutup Reflektif',
  ].join('\n');

  const blocks = parseArticleBodyBlocks(sample);
  assert.deepEqual(blocks, [
    {
      type: 'paragraph',
      text: 'Paragraf pembuka yang cukup panjang sebagai pengantar gagasan utama kader.',
    },
    { type: 'heading', text: 'Arah Gerakan Pelajar' },
    { type: 'paragraph', text: 'Isi pembahasan pertama yang rapi.' },
    {
      type: 'list',
      ordered: false,
      items: ['Menguatkan budaya literasi', 'Memperluas ruang kaderisasi'],
    },
    {
      type: 'list',
      ordered: true,
      items: ['Tahap konsolidasi', 'Tahap eksekusi program'],
    },
    {
      type: 'quote',
      text: 'Ilmu yang diamalkan akan menerangi langkah organisasi.',
    },
    { type: 'heading', text: 'Penutup Reflektif' },
  ]);
  assert.deepEqual(parseArticleBodyBlocks('   '), []);
});

import { safeParseJson } from './wacana-utils.ts';
import { createDefaultPublicBundle } from './default-public-bundle.ts';

test('safeParseJson parses valid JSON and rejects plain-text Vercel 404 or HTML cleanly', async () => {
  const validRes = new Response(JSON.stringify({ ok: true, value: 42 }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
  const parsed = await safeParseJson<{ ok: boolean; value: number }>(validRes);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.value, 42);

  const vercel404 = new Response('The page could not be found\n\nNOT_FOUND', {
    status: 404,
    headers: { 'Content-Type': 'text/plain' },
  });
  await assert.rejects(() => safeParseJson(vercel404), /404/);

  const html502 = new Response('<!doctype html><html><body>Bad Gateway</body></html>', {
    status: 502,
    headers: { 'Content-Type': 'text/html' },
  });
  await assert.rejects(() => safeParseJson(html502), /Server/);
});

test('createDefaultPublicBundle returns published publications and active ticker cleanly', () => {
  const bundle = createDefaultPublicBundle();
  assert.ok(bundle.publications.length > 0);
  assert.ok(bundle.publications.every((p) => p.status === 'PUBLISHED'));
  assert.ok(bundle.leaders.every((l) => !l.archived));
  assert.ok(bundle.ticker.every((t) => t.active));
  assert.ok(bundle.repositories.length > 0);
  assert.equal(bundle.settings.siteName, 'WACANA');
});



