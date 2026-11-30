import type { AspirasiItem } from '../types/wacana.ts';

export interface AspirasiNotificationPayload {
  id: string;
  tag: string;
  trackingCode: string;
  title: string;
  body: string;
  category: string;
  senderName: string;
  createdAt: string;
}

export function isUnrespondedAspirasi(item: Pick<AspirasiItem, 'status'>): boolean {
  return item.status === 'Diterima';
}

export function getUnrespondedAspirasi(items: AspirasiItem[]): AspirasiItem[] {
  return [...items]
    .filter((item) => isUnrespondedAspirasi(item))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function mergeAspirasiItem(list: AspirasiItem[], incoming: AspirasiItem): AspirasiItem[] {
  const existingIdx = list.findIndex((item) => item.id === incoming.id);
  if (existingIdx !== -1) {
    const next = [...list];
    next[existingIdx] = incoming;
    return next.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
  return [incoming, ...list].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function buildAspirasiNotificationPayload(item: AspirasiItem): AspirasiNotificationPayload {
  const sender = (item.name || 'Pengirim').trim();
  const category = (item.category || 'Umum').trim();
  const cleanMessage = (item.message || '').replace(/\s+/g, ' ').trim();
  const snippet = cleanMessage.length > 110 ? `${cleanMessage.slice(0, 107)}…` : cleanMessage;

  return {
    id: item.id,
    tag: `wacana-aspirasi-${item.id}`,
    trackingCode: item.trackingCode,
    title: `Aspirasi Baru Belum Ditanggapi (${item.trackingCode})`,
    body: `${sender} · ${category}: ${snippet}`,
    category,
    senderName: sender,
    createdAt: item.createdAt,
  };
}

export function formatRelativeTimeId(isoDate: string, now: Date = new Date()): string {
  const ts = new Date(isoDate).getTime();
  if (Number.isNaN(ts)) return 'Baru saja';
  const diffMs = Math.max(0, now.getTime() - ts);
  const diffMinutes = Math.floor(diffMs / 60000);
  if (diffMinutes < 1) return 'Baru saja';
  if (diffMinutes < 60) return `${diffMinutes} mnt lalu`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} hari lalu`;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(ts));
}
