import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidOfflineBundle,
  loadOfflineBundle,
  parseOfflineBundle,
  recordOfflineArticleId,
  saveOfflineBundle,
  serializeOfflineBundle,
  shouldCacheApiPath,
} from './offline-cache.ts';
import {
  DEFAULT_AGENDAS,
  DEFAULT_BLOCKS,
  DEFAULT_LEADERS,
  DEFAULT_PUBLICATIONS,
  DEFAULT_REPOSITORIES,
  DEFAULT_SETTINGS,
  DEFAULT_TICKER,
} from '../../server/seed.ts';
import type { WacanaBundle } from '../types/wacana.ts';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  };
}

function createSampleBundle(): WacanaBundle {
  return {
    settings: DEFAULT_SETTINGS,
    blocks: DEFAULT_BLOCKS,
    publications: DEFAULT_PUBLICATIONS,
    agendas: DEFAULT_AGENDAS,
    leaders: DEFAULT_LEADERS,
    ticker: DEFAULT_TICKER,
    repositories: DEFAULT_REPOSITORIES,
  };
}

test('shouldCacheApiPath allows only public read endpoints and rejects private admin/auth/vault APIs', () => {
  assert.equal(shouldCacheApiPath('/api/public/bundle'), true);
  assert.equal(shouldCacheApiPath('/api/content/global-search?q=makesta'), true);
  assert.equal(shouldCacheApiPath('/api/vault'), false);
  assert.equal(shouldCacheApiPath('/api/vault/vlt-123'), false);
  assert.equal(shouldCacheApiPath('/api/dashboard'), false);
  assert.equal(shouldCacheApiPath('/api/analytics/summary'), false);
  assert.equal(shouldCacheApiPath('/api/auth/login'), false);
  assert.equal(shouldCacheApiPath('/api/aspirasi/track/WAC-2026-0001'), false);
});

test('saveOfflineBundle and loadOfflineBundle roundtrip public articles cleanly while stripping unknown fields', () => {
  const storage = createMemoryStorage();
  const sample = createSampleBundle();
  const polluted = { ...sample, vault: [{ id: 'secret' }] } as unknown as WacanaBundle;

  assert.equal(isValidOfflineBundle(sample), true);
  assert.equal(isValidOfflineBundle({}), false);

  assert.equal(saveOfflineBundle(polluted, storage), true);
  const loaded = loadOfflineBundle(storage);
  assert.ok(loaded);
  assert.equal(loaded.bundle.publications.length, DEFAULT_PUBLICATIONS.length);
  assert.equal('vault' in loaded.bundle, false);

  assert.equal(parseOfflineBundle('{bad-json'), null);
  assert.equal(serializeOfflineBundle(sample, '2026-11-27T00:00:00.000Z').includes('2026-11-27T00:00:00.000Z'), true);
});

test('recordOfflineArticleId deduplicates and keeps newest read articles first', () => {
  const storage = createMemoryStorage();
  assert.deepEqual(recordOfflineArticleId('pub-1', storage), ['pub-1']);
  assert.deepEqual(recordOfflineArticleId('pub-2', storage), ['pub-2', 'pub-1']);
  assert.deepEqual(recordOfflineArticleId('pub-1', storage), ['pub-1', 'pub-2']);
});
