import type {
  AgendaItem,
  KnowledgeRepository,
  Leader,
  Publication,
  TickerItem,
} from '../types/wacana.ts';

const LEGACY_EXPOSED_PASSWORDS = new Set([
  'Wacana@Patrol2025',
  'wacana@patrol2025',
  'admin123',
  'password',
  '12345678',
]);

export interface PasswordValidationResult {
  valid: boolean;
  error?: string;
}

export function validateNewPassword(password: string): PasswordValidationResult {
  if (typeof password !== 'string' || password.length < 8) {
    return {
      valid: false,
      error: 'Kata sandi baru minimal 8 karakter.',
    };
  }
  if (password.length > 128) {
    return {
      valid: false,
      error: 'Kata sandi maksimal 128 karakter.',
    };
  }
  if (LEGACY_EXPOSED_PASSWORDS.has(password.trim())) {
    return {
      valid: false,
      error: 'Kata sandi bawaan atau kata sandi umum tidak diizinkan. Gunakan kata sandi baru yang kuat.',
    };
  }
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasDigitOrSymbol = /[\d\W_]/.test(password);
  const isLongPassphrase = password.length >= 16 && hasLetter;
  if (!isLongPassphrase && (!hasLetter || !hasDigitOrSymbol)) {
    return {
      valid: false,
      error: 'Kombinasikan huruf dengan angka/simbol (min. 8 karakter) atau gunakan frasa sandi minimal 16 karakter.',
    };
  }
  return { valid: true };
}

export function estimateReadingMinutes(body: string): number {
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 180));
}

export function formatIndonesianDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
  ];
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatIndonesianLongDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  const months = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatReadCount(
  count?: number,
  mode: 'short' | 'long' | 'views' = 'short'
): string {
  const safe = Number.isFinite(count) ? Math.max(0, Math.floor(count as number)) : 0;
  const formatted = safe.toLocaleString('id-ID');
  if (mode === 'views') return `${formatted} kali dilihat`;
  return mode === 'long' ? `${formatted} kali dibaca` : `${formatted} dibaca`;
}

export function attachPublicationReadCounts(
  publications: Publication[],
  articleReads?: Record<string, number>
): Publication[] {
  const readsMap = articleReads || {};
  return publications.map((pub) => ({
    ...pub,
    readCount:
      typeof readsMap[pub.id] === 'number' && Number.isFinite(readsMap[pub.id])
        ? Math.max(0, Math.floor(readsMap[pub.id]))
        : pub.readCount ?? 0,
  }));
}

export function formatFullIndonesianHeaderDate(date: Date = new Date()): string {
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const months = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

export function sanitizeSafeUrl(url: string): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return '#';
  if (trimmed.startsWith('#') || trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:') {
      return trimmed;
    }
  } catch {
    return '#';
  }
  return '#';
}

export const DEFAULT_PUBLICATION_IMAGE =
  '/src/assets/images/hero_featured_movement_1795689324443.jpg';

export const MAX_UPLOAD_IMAGE_BYTES = 5 * 1024 * 1024;

export function sanitizeImageSource(url: string, fallback = ''): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

export interface ParsedImageUpload {
  ok: true;
  ext: 'png' | 'jpg' | 'webp' | 'gif';
  mime: string;
  bytes: Uint8Array;
}

export interface ParsedImageError {
  ok: false;
  error: string;
}

function hasMagicBytes(bytes: Uint8Array, expected: number[], offset = 0): boolean {
  if (bytes.length < offset + expected.length) return false;
  for (let i = 0; i < expected.length; i += 1) {
    if (bytes[offset + i] !== expected[i]) return false;
  }
  return true;
}

export function parseImageDataUrl(dataUrl: string): ParsedImageUpload | ParsedImageError {
  if (typeof dataUrl !== 'string') {
    return { ok: false, error: 'Format gambar tidak valid.' };
  }
  const match = dataUrl.trim().match(/^data:(image\/(png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) {
    return {
      ok: false,
      error: 'Gunakan format foto PNG, JPG, WebP, atau GIF (SVG dan berkas non-gambar tidak diizinkan).',
    };
  }

  const rawSubtype = match[2].toLowerCase();
  const base64Body = match[3];
  const estimatedBytes = Math.floor((base64Body.length * 3) / 4);
  if (estimatedBytes === 0 || estimatedBytes > MAX_UPLOAD_IMAGE_BYTES) {
    return {
      ok: false,
      error: 'Ukuran gambar maksimal 5 MB.',
    };
  }

  let bytes: Uint8Array;
  try {
    const binary = atob(base64Body);
    bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
  } catch {
    return { ok: false, error: 'Data gambar base64 rusak atau tidak valid.' };
  }

  if (bytes.length === 0 || bytes.length > MAX_UPLOAD_IMAGE_BYTES) {
    return { ok: false, error: 'Ukuran gambar maksimal 5 MB.' };
  }

  const isPng = hasMagicBytes(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const isJpeg = hasMagicBytes(bytes, [0xff, 0xd8, 0xff]);
  const isGif =
    hasMagicBytes(bytes, [0x47, 0x49, 0x46, 0x38, 0x37, 0x61]) ||
    hasMagicBytes(bytes, [0x47, 0x49, 0x46, 0x38, 0x39, 0x61]);
  const isWebp =
    hasMagicBytes(bytes, [0x52, 0x49, 0x46, 0x46], 0) &&
    hasMagicBytes(bytes, [0x57, 0x45, 0x42, 0x50], 8);

  if ((rawSubtype === 'png' && isPng)) {
    return { ok: true, ext: 'png', mime: 'image/png', bytes };
  }
  if ((rawSubtype === 'jpeg' || rawSubtype === 'jpg') && isJpeg) {
    return { ok: true, ext: 'jpg', mime: 'image/jpeg', bytes };
  }
  if (rawSubtype === 'gif' && isGif) {
    return { ok: true, ext: 'gif', mime: 'image/gif', bytes };
  }
  if (rawSubtype === 'webp' && isWebp) {
    return { ok: true, ext: 'webp', mime: 'image/webp', bytes };
  }

  return {
    ok: false,
    error: 'Isi berkas gambar tidak cocok dengan format PNG, JPG, WebP, atau GIF.',
  };
}

export type ImageOrientation = 'portrait' | 'landscape' | 'square';

export function detectImageOrientation(width: number, height: number): ImageOrientation {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return 'landscape';
  }
  if (height > width * 1.04) return 'portrait';
  if (width > height * 1.04) return 'landscape';
  return 'square';
}

export function generateTrackingCode(sequenceNumber: number): string {
  const padded = String(Math.max(1, sequenceNumber)).padStart(4, '0');
  const year = new Date().getFullYear();
  return `WAC-${year}-${padded}`;
}

export function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 70);
}

export function buildArticleShareUrl(origin: string, slug: string): string {
  const cleanOrigin = (origin || '').replace(/\/+$/, '');
  const cleanSlug = encodeURIComponent((slug || '').trim());
  return `${cleanOrigin}/#publikasi-${cleanSlug}`;
}

export function buildShareCaption(params: {
  title: string;
  excerpt?: string;
  url: string;
}): string {
  const cleanTitle = (params.title || '').trim();
  const cleanExcerpt = (params.excerpt || '').trim();
  const cleanUrl = (params.url || '').trim();
  const lines: string[] = [];
  if (cleanTitle) lines.push(cleanTitle);
  if (cleanExcerpt) lines.push('', cleanExcerpt);
  if (cleanUrl) lines.push('', `Baca selengkapnya di Portal Resmi WACANA:\n${cleanUrl}`);
  return lines.join('\n');
}

export interface ArticleShareLinks {
  url: string;
  whatsapp: string;
  telegram: string;
  twitter: string;
  facebook: string;
  instagram: string;
  tiktok: string;
  caption: string;
}

export function buildShareLinks(params: {
  title: string;
  excerpt?: string;
  url: string;
}): ArticleShareLinks {
  const cleanTitle = (params.title || '').trim();
  const cleanUrl = (params.url || '').trim();
  const whatsappText = cleanTitle ? `${cleanTitle}\n\n${cleanUrl}` : cleanUrl;

  return {
    url: cleanUrl,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(whatsappText)}`,
    telegram: `https://t.me/share/url?url=${encodeURIComponent(cleanUrl)}&text=${encodeURIComponent(cleanTitle)}`,
    twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(cleanTitle)}&url=${encodeURIComponent(cleanUrl)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(cleanUrl)}`,
    instagram: 'https://www.instagram.com/',
    tiktok: 'https://www.tiktok.com/',
    caption: buildShareCaption({
      title: cleanTitle,
      excerpt: params.excerpt,
      url: cleanUrl,
    }),
  };
}

export function findPublicationByHash(
  publications: Publication[],
  hash: string
): Publication | null {
  const prefix = '#publikasi-';
  if (typeof hash !== 'string' || !hash.startsWith(prefix)) return null;
  let targetSlug = hash.slice(prefix.length).trim();
  try {
    targetSlug = decodeURIComponent(targetSlug);
  } catch {
    // keep raw if malformed percent encoding
  }
  if (!targetSlug) return null;
  return (
    publications.find((p) => p.slug.toLowerCase() === targetSlug.toLowerCase()) || null
  );
}

export interface GlobalSearchResults {
  publications: Publication[];
  agendas: AgendaItem[];
  leaders: Leader[];
  repositories: KnowledgeRepository[];
  ticker: TickerItem[];
}

export function searchWacanaContent(
  query: string,
  data: {
    publications: Publication[];
    agendas: AgendaItem[];
    leaders: Leader[];
    repositories: KnowledgeRepository[];
    ticker: TickerItem[];
  },
  includeDrafts = false
): GlobalSearchResults {
  const q = query.trim().toLowerCase();
  const visiblePubs = includeDrafts
    ? data.publications
    : data.publications.filter((p) => p.status === 'PUBLISHED');

  if (!q) {
    return {
      publications: visiblePubs.slice(0, 6),
      agendas: data.agendas.slice(0, 4),
      leaders: data.leaders.filter((l) => !l.archived).slice(0, 4),
      repositories: data.repositories,
      ticker: data.ticker.filter((t) => t.active),
    };
  }

  return {
    publications: visiblePubs.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.body.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.authorName.toLowerCase().includes(q)
    ),
    agendas: data.agendas.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.location.toLowerCase().includes(q) ||
        a.type.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q)
    ),
    leaders: data.leaders.filter(
      (l) =>
        (includeDrafts || !l.archived) &&
        (l.name.toLowerCase().includes(q) ||
          l.role.toLowerCase().includes(q) ||
          l.affiliation.toLowerCase().includes(q) ||
          l.bidang.toLowerCase().includes(q))
    ),
    repositories: data.repositories.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.entries.some(
          (e) => e.title.toLowerCase().includes(q) || e.summary.toLowerCase().includes(q)
        )
    ),
    ticker: data.ticker.filter(
      (t) =>
        (includeDrafts || t.active) &&
        (t.text.toLowerCase().includes(q) || t.category.toLowerCase().includes(q))
    ),
  };
}

export type ArticleBlock =
  | { type: 'heading'; text: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'quote'; text: string }
  | { type: 'paragraph'; text: string };

export function parseArticleBodyBlocks(body: string): ArticleBlock[] {
  const normalized = (body || '').replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const chunks = normalized
    .split(/\n\s*\n/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);

  const blocks: ArticleBlock[] = [];

  for (let idx = 0; idx < chunks.length; idx += 1) {
    const chunk = chunks[idx];
    const lines = chunk
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    if (lines.length === 0) continue;

    // Markdown heading (e.g. "## Gagasan Utama")
    if (lines.length === 1) {
      const headingMatch = lines[0].match(/^#{1,3}\s+(.+)$/);
      if (headingMatch) {
        blocks.push({ type: 'heading', text: headingMatch[1].trim() });
        continue;
      }
    }

    // Bullet or numbered list block
    const isUnorderedList = lines.every((line) => /^[-*•]\s+/.test(line));
    if (isUnorderedList) {
      blocks.push({
        type: 'list',
        ordered: false,
        items: lines.map((line) => line.replace(/^[-*•]\s+/, '').trim()),
      });
      continue;
    }

    const isOrderedList = lines.every((line) => /^\d+[.)]\s+/.test(line));
    if (isOrderedList) {
      blocks.push({
        type: 'list',
        ordered: true,
        items: lines.map((line) => line.replace(/^\d+[.)]\s+/, '').trim()),
      });
      continue;
    }

    // Editorial quote block starting with ">"
    if (lines.every((line) => /^>\s*/.test(line))) {
      blocks.push({
        type: 'quote',
        text: lines.map((line) => line.replace(/^>\s*/, '').trim()).join(' '),
      });
      continue;
    }

    // Standalone short subheading after the opening paragraph
    const joined = lines.join(' ');
    const wordCount = joined.split(/\s+/).filter(Boolean).length;
    if (
      idx > 0 &&
      lines.length === 1 &&
      joined.length >= 4 &&
      joined.length <= 72 &&
      wordCount <= 9 &&
      !/[.,!?;:]$/.test(joined)
    ) {
      blocks.push({ type: 'heading', text: joined });
      continue;
    }

    blocks.push({ type: 'paragraph', text: joined });
  }

  return blocks;
}

export async function safeParseJson<T = Record<string, unknown>>(res: Response): Promise<T> {
  const raw = await res.text();
  const trimmed = raw.trim();
  if (!trimmed) {
    if (!res.ok) {
      throw new Error(
        res.status === 404
          ? 'Layanan API tidak ditemukan (404).'
          : 'Server mengembalikan respons kosong.'
      );
    }
    return {} as T;
  }

  try {
    return JSON.parse(trimmed) as T;
  } catch {
    if (res.status === 404) {
      throw new Error('Layanan API belum tersedia di host ini (404).');
    }
    if (res.status >= 500) {
      throw new Error('Server sedang mengalami kendala sementara.');
    }
    throw new Error('Respons server bukan format JSON yang valid.');
  }
}

