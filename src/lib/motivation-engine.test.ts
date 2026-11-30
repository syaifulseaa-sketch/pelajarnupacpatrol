import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeArticleForMotivation,
  createDefaultMotivationSettings,
  generateSmartMotivations,
  MOTIVATION_MILESTONES,
  resolveArticleMotivations,
} from './motivation-engine.ts';
import type { Publication } from '../types/wacana.ts';

function makePub(overrides: Partial<Publication> = {}): Publication {
  return {
    id: 'pub-test-1',
    slug: 'artikel-uji',
    kicker: 'Berita',
    title: 'Menumbuhkan Budaya Literasi Pelajar di Sekolah dan Madrasah',
    excerpt: 'Gerakan membaca dan berdiskusi membuka cakrawala ilmu bagi pelajar Kecamatan Patrol.',
    body: 'Pendidikan dan literasi merupakan fondasi utama kemajuan pelajar. Melalui taman baca dan bedah buku, kader dilatih berpikir kritis.',
    pullQuote: 'Membaca adalah jalan sunyi yang melahirkan pemimpin berwawasan.',
    authorName: 'Nadia Rahmawati',
    authorRole: 'Redaksi WACANA',
    category: 'Pendidikan',
    image: '/a.jpg',
    gallery: [{ url: '/a.jpg', caption: 'Foto' }],
    featured: false,
    status: 'PUBLISHED',
    publishedAt: '2026-11-24T00:00:00.000Z',
    order: 1,
    ...overrides,
  };
}

test('analyzeArticleForMotivation detects article domain and core focus phrase', () => {
  const edu = analyzeArticleForMotivation(makePub());
  assert.equal(edu.primaryTopic, 'pendidikan');
  assert.ok(edu.focusPhrase.includes('Menumbuhkan Budaya Literasi'));
  assert.ok(edu.coreIdea.length >= 15);

  const islam = analyzeArticleForMotivation(
    makePub({
      category: 'Berita',
      title: 'Merawat Akhlak Santri dan Tradisi Aswaja di Pesantren',
      excerpt: 'Kesabaran dan adab pesantren menjadi benteng moral pelajar NU.',
      body: 'Kiai dan ulama Nahdlatul Ulama menanamkan ibadah dan akhlak mulia bagi santri.',
      pullQuote: '',
    })
  );
  assert.equal(islam.primaryTopic, 'keislaman');
});

test('generateSmartMotivations returns 5 unique milestone quotes aligned to 20-100% progression', () => {
  const items = generateSmartMotivations(makePub(), 'inspiratif');
  assert.equal(items.length, 5);
  assert.deepEqual(
    items.map((i) => i.milestone),
    MOTIVATION_MILESTONES
  );

  const uniqueTexts = new Set(items.map((i) => i.text));
  assert.equal(uniqueTexts.size, 5);
  assert.ok(items[4].text.includes('Menumbuhkan Budaya Literasi'));
});

test('resolveArticleMotivations respects disabled flag and article/category custom overrides', () => {
  const pub = makePub({
    customMotivations: [
      {
        id: 'c-20',
        milestone: 20,
        text: 'Motivasi khusus admin pembuka bacaan.',
        source: 'manual',
      },
    ],
  });

  const enabledSettings = createDefaultMotivationSettings();
  const resolved = resolveArticleMotivations(pub, enabledSettings);
  assert.equal(resolved.length, 5);
  assert.equal(resolved[0].text, 'Motivasi khusus admin pembuka bacaan.');
  assert.equal(resolved[0].source, 'manual');

  const disabledSettings = { ...enabledSettings, enabled: false };
  assert.deepEqual(resolveArticleMotivations(pub, disabledSettings), []);

  const perArticleDisabled = makePub({ motivationEnabled: false });
  assert.deepEqual(resolveArticleMotivations(perArticleDisabled, enabledSettings), []);
});
