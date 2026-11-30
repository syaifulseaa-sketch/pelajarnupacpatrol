import assert from 'node:assert/strict';
import test from 'node:test';
import type { AspirasiItem } from '../types/wacana.ts';
import {
  buildAspirasiNotificationPayload,
  formatRelativeTimeId,
  getUnrespondedAspirasi,
  isUnrespondedAspirasi,
  mergeAspirasiItem,
} from './aspirasi-notifications.ts';

function makeAspirasi(overrides: Partial<AspirasiItem> = {}): AspirasiItem {
  return {
    id: 'asp-1',
    trackingCode: 'WCN-0001',
    name: 'Nadia Putri',
    email: 'nadia@example.com',
    category: 'Kaderisasi',
    message: 'Mohon jadwal MAKESTA bulan depan diumumkan lebih awal untuk komisariat sekolah.',
    status: 'Diterima',
    adminNote: 'Menunggu peninjauan sekretariat.',
    createdAt: '2026-11-27T10:00:00.000Z',
    updatedAt: '2026-11-27T10:00:00.000Z',
    ...overrides,
  };
}

test('isUnrespondedAspirasi and getUnrespondedAspirasi filter Diterima items sorted newest first', () => {
  const older = makeAspirasi({ id: 'asp-1', trackingCode: 'WCN-0001', createdAt: '2026-11-27T08:00:00.000Z', status: 'Diterima' });
  const responded = makeAspirasi({ id: 'asp-2', trackingCode: 'WCN-0002', createdAt: '2026-11-27T09:00:00.000Z', status: 'Ditinjau' });
  const newer = makeAspirasi({ id: 'asp-3', trackingCode: 'WCN-0003', createdAt: '2026-11-27T11:00:00.000Z', status: 'Diterima' });

  assert.equal(isUnrespondedAspirasi(older), true);
  assert.equal(isUnrespondedAspirasi(responded), false);

  const unresponded = getUnrespondedAspirasi([older, responded, newer]);
  assert.deepEqual(
    unresponded.map((item) => item.id),
    ['asp-3', 'asp-1']
  );
});

test('mergeAspirasiItem upserts idempotently without duplicating existing items', () => {
  const first = makeAspirasi({ id: 'asp-1', status: 'Diterima' });
  const second = makeAspirasi({ id: 'asp-2', trackingCode: 'WCN-0002', createdAt: '2026-11-27T11:00:00.000Z', status: 'Diterima' });

  const afterInsert = mergeAspirasiItem([first], second);
  assert.equal(afterInsert.length, 2);
  assert.equal(afterInsert[0].id, 'asp-2');

  const duplicateBroadcast = mergeAspirasiItem(afterInsert, second);
  assert.equal(duplicateBroadcast.length, 2);

  const updated = mergeAspirasiItem(duplicateBroadcast, { ...first, status: 'Ditindaklanjuti' });
  assert.equal(updated.length, 2);
  assert.equal(updated.find((item) => item.id === 'asp-1')?.status, 'Ditindaklanjuti');
});

test('buildAspirasiNotificationPayload formats concise push alert metadata and truncates long bodies', () => {
  const longMessage = 'A'.repeat(160);
  const item = makeAspirasi({
    id: 'asp-99',
    trackingCode: 'WCN-0099',
    name: 'Ahmad Fadhil',
    category: 'Literasi & Pendidikan',
    message: longMessage,
  });

  const payload = buildAspirasiNotificationPayload(item);
  assert.equal(payload.tag, 'wacana-aspirasi-asp-99');
  assert.equal(payload.title, 'Aspirasi Baru Belum Ditanggapi (WCN-0099)');
  assert.ok(payload.body.startsWith('Ahmad Fadhil · Literasi & Pendidikan: '));
  assert.ok(payload.body.endsWith('…'));
  assert.ok(payload.body.length < 160);
});

test('formatRelativeTimeId formats minutes, hours, and days cleanly', () => {
  const now = new Date('2026-11-27T12:00:00.000Z');
  assert.equal(formatRelativeTimeId('2026-11-27T11:59:45.000Z', now), 'Baru saja');
  assert.equal(formatRelativeTimeId('2026-11-27T11:45:00.000Z', now), '15 mnt lalu');
  assert.equal(formatRelativeTimeId('2026-11-27T09:00:00.000Z', now), '3 jam lalu');
  assert.equal(formatRelativeTimeId('2026-11-25T12:00:00.000Z', now), '2 hari lalu');
});
