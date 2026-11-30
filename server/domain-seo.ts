import type { Request } from 'express';
import { isHttpsRequest } from './auth.ts';
import type { Publication } from '../src/types/wacana.ts';

const DEFAULT_PUBLIC_ORIGIN = 'https://wacana-patrol.vercel.app';
const SAFE_HOST_PATTERN = /^[a-z0-9.-]+(:\d{1,5})?$/;

export function sanitizeHostHeader(rawHost: unknown): string | null {
  if (typeof rawHost !== 'string') return null;
  const first = rawHost.split(',')[0].trim().toLowerCase();
  if (!first || first.length > 253) return null;
  if (first.includes('..') || first.startsWith('.') || first.startsWith('-')) return null;
  if (!SAFE_HOST_PATTERN.test(first)) return null;
  return first;
}

export function resolvePublicOrigin(req: Request): string {
  const forwardedHost = sanitizeHostHeader(req.headers['x-forwarded-host']);
  const directHost = sanitizeHostHeader(req.headers.host);
  const host = forwardedHost || directHost;
  if (!host) {
    return DEFAULT_PUBLIC_ORIGIN;
  }

  const isLocalHost =
    host === 'localhost' ||
    host.startsWith('localhost:') ||
    host === '127.0.0.1' ||
    host.startsWith('127.0.0.1:');

  const protocol = isHttpsRequest(req) || !isLocalHost ? 'https' : 'http';
  return `${protocol}://${host}`;
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildRobotsTxt(origin: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    '',
    `Sitemap: ${cleanOrigin}/sitemap.xml`,
    '',
  ].join('\n');
}

export function buildSitemapXml(origin: string, publications: Publication[]): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const nowIso = new Date().toISOString();

  const staticEntries = [
    { loc: `${cleanOrigin}/`, lastmod: nowIso, changefreq: 'daily', priority: '1.0' },
    { loc: `${cleanOrigin}/#publikasi`, lastmod: nowIso, changefreq: 'daily', priority: '0.9' },
    { loc: `${cleanOrigin}/#agenda`, lastmod: nowIso, changefreq: 'weekly', priority: '0.8' },
  ];

  const publishedEntries = publications
    .filter((pub) => pub.status === 'PUBLISHED')
    .map((pub) => {
      const slugOrId = encodeURIComponent((pub.slug || pub.id || '').trim());
      const rawDate = pub.updatedAt || pub.publishedAt;
      const parsedDate = rawDate ? new Date(rawDate) : null;
      const lastmod =
        parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString() : nowIso;
      return {
        loc: `${cleanOrigin}/#publikasi-${slugOrId}`,
        lastmod,
        changefreq: 'weekly',
        priority: '0.7',
      };
    });

  const urlBlocks = [...staticEntries, ...publishedEntries]
    .map(
      (entry) =>
        `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>\n    <lastmod>${escapeXml(entry.lastmod)}</lastmod>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlBlocks}\n</urlset>\n`;
}
