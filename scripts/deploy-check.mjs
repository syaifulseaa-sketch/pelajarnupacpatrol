#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import dns from 'node:dns/promises';

const cwd = process.cwd();

function parseArgs(argv) {
  let targetUrl = '';
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg.startsWith('--url=')) {
      targetUrl = arg.slice('--url='.length).trim();
    } else if (arg === '--url' && argv[i + 1]) {
      targetUrl = String(argv[i + 1]).trim();
      i += 1;
    } else if (!arg.startsWith('-') && !targetUrl) {
      targetUrl = arg.trim();
    }
  }
  return { targetUrl };
}

function normalizeUrl(raw) {
  if (!raw) return '';
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(trimmed)) return `http://${trimmed}`;
  return `https://${trimmed}`;
}

function readLocalEnvFile() {
  const envPath = path.join(cwd, '.env');
  const map = {};
  if (!fs.existsSync(envPath)) return map;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^(['"])(.*)\1$/, '$2');
    map[key] = val;
  }
  return map;
}

function pickEnv(localEnv, ...names) {
  for (const name of names) {
    const val = (process.env[name] || localEnv[name] || '').trim().replace(/^(['"])(.*)\1$/, '$2');
    if (val) return val;
  }
  return '';
}

function printLine(status, label, detail = '') {
  const badge = status === 'ok' ? '[OK]' : status === 'warn' ? '[INFO]' : '[PERLU CEK]';
  console.log(`${badge} ${label}${detail ? ` — ${detail}` : ''}`);
}

async function runLocalPreflight() {
  console.log('\n=== 1. CEK KESIAPAN PROYEK LOKAL ===');
  const requiredFiles = ['package.json', 'vercel.json', 'api/index.ts', 'data/wacana-store.json'];
  let allFilesOk = true;
  for (const rel of requiredFiles) {
    const exists = fs.existsSync(path.join(cwd, rel));
    printLine(exists ? 'ok' : 'fail', `File ${rel}`, exists ? 'tersedia' : 'tidak ditemukan');
    if (!exists) allFilesOk = false;
  }

  const localEnv = readLocalEnvFile();
  const redisUrl = pickEnv(localEnv, 'UPSTASH_REDIS_REST_URL', 'KV_REST_API_URL');
  const redisToken = pickEnv(localEnv, 'UPSTASH_REDIS_REST_TOKEN', 'KV_REST_API_TOKEN');
  const adminPasscode = pickEnv(localEnv, 'ADMIN_PASSCODE');

  if (redisUrl && redisToken) {
    const validHttps = redisUrl.startsWith('https://');
    printLine(
      validHttps ? 'ok' : 'fail',
      'Konfigurasi Upstash Redis lokal',
      validHttps ? 'URL & Token terbaca (format HTTPS valid)' : 'URL Redis harus diawali https://'
    );
  } else {
    printLine(
      'warn',
      'Konfigurasi Upstash Redis lokal belum diisi di .env',
      'Tidak masalah jika sudah terhubung via Vercel Marketplace (UPSTASH_REDIS_REST_URL & UPSTASH_REDIS_REST_TOKEN).'
    );
  }

  printLine(
    'ok',
    'ADMIN_PASSCODE',
    adminPasscode ? 'disetel via environment variable' : 'menggunakan kata sandi admin tersimpan / aktivasi pertama'
  );

  return allFilesOk;
}

async function fetchJsonWithTimeout(url, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
    return { ok: res.ok, status: res.status, json, text };
  } finally {
    clearTimeout(timer);
  }
}

async function runLiveDomainCheck(rawUrl) {
  const baseUrl = normalizeUrl(rawUrl);
  const parsed = new URL(baseUrl);
  console.log(`\n=== 2. CEK DOMAIN LIVE: ${baseUrl} ===`);

  let hasError = false;

  if (parsed.hostname !== 'localhost' && parsed.hostname !== '127.0.0.1') {
    try {
      const addresses = await dns.lookup(parsed.hostname, { all: true });
      const ipList = addresses.map((a) => a.address).join(', ');
      printLine('ok', `DNS Resolve (${parsed.hostname})`, ipList);
    } catch (err) {
      hasError = true;
      printLine('fail', `DNS Resolve (${parsed.hostname})`, err?.code || 'Domain belum mengarah ke DNS manapun');
      console.log('\nRekomendasi Record DNS di Registrar / Cloudflare:');
      console.log('  - Tipe A     | Name: @   | Value: 76.76.21.21');
      console.log('  - Tipe CNAME | Name: www | Value: cname.vercel-dns.com');
      console.log('  (Jika pakai Cloudflare, set Proxy status = DNS Only saat verifikasi SSL awal)\n');
      return false;
    }
  }

  try {
    const health = await fetchJsonWithTimeout(`${baseUrl}/api/health`);
    if (!health.ok || !health.json?.ok) {
      hasError = true;
      printLine('fail', 'Endpoint /api/health', `HTTP ${health.status}`);
    } else {
      const { vercel, redisConfigured, storageInfo } = health.json;
      printLine('ok', 'SSL & API Vercel (/api/health)', `HTTPS aktif (vercel=${Boolean(vercel)})`);
      if (redisConfigured && storageInfo?.persistent) {
        printLine('ok', 'Upstash Redis & Penyimpanan Permanen', storageInfo.label || 'Terhubung');
      } else {
        hasError = true;
        printLine(
          'fail',
          'Upstash Redis belum aktif di Production',
          'Pastikan UPSTASH_REDIS_REST_URL dan UPSTASH_REDIS_REST_TOKEN aktif untuk Production di Vercel lalu Redeploy.'
        );
      }
    }
  } catch (err) {
    hasError = true;
    printLine('fail', 'Koneksi HTTPS ke /api/health', err?.message || 'Gagal terhubung');
  }

  try {
    const bundle = await fetchJsonWithTimeout(`${baseUrl}/api/public/bundle`);
    if (bundle.ok && bundle.json?.ok) {
      const pubCount = Array.isArray(bundle.json?.data?.publications)
        ? bundle.json.data.publications.length
        : 0;
      const agendaCount = Array.isArray(bundle.json?.data?.agendas)
        ? bundle.json.data.agendas.length
        : 0;
      printLine('ok', 'Data Publik (/api/public/bundle)', `${pubCount} artikel, ${agendaCount} agenda siap tayang`);
    } else {
      hasError = true;
      printLine('fail', 'Data Publik (/api/public/bundle)', `HTTP ${bundle.status}`);
    }
  } catch (err) {
    hasError = true;
    printLine('fail', 'Data Publik (/api/public/bundle)', err?.message || 'Gagal memuat');
  }

  try {
    const authStatus = await fetchJsonWithTimeout(`${baseUrl}/api/auth/status`);
    if (authStatus.ok && authStatus.json?.ok) {
      printLine(
        'ok',
        'Status Autentikasi Admin (/api/auth/status)',
        authStatus.json.requiresSetup ? 'Siap aktivasi sandi pertama' : 'Akun admin siap login'
      );
    } else {
      hasError = true;
      printLine('fail', 'Status Autentikasi Admin', `HTTP ${authStatus.status}`);
    }
  } catch (err) {
    hasError = true;
    printLine('fail', 'Status Autentikasi Admin', err?.message || 'Gagal memuat');
  }

  try {
    const robotsRes = await fetch(`${baseUrl}/robots.txt`);
    const robotsText = await robotsRes.text();
    const expectedHost = parsed.host.toLowerCase();
    if (robotsRes.ok && robotsText.toLowerCase().includes(expectedHost)) {
      printLine('ok', 'SEO Domain (/robots.txt)', `Sitemap mengarah ke ${parsed.origin}/sitemap.xml`);
    } else {
      printLine('warn', 'SEO Domain (/robots.txt)', `HTTP ${robotsRes.status}`);
    }
  } catch (err) {
    printLine('warn', 'SEO Domain (/robots.txt)', err?.message || 'Tidak dapat diakses');
  }

  return !hasError;
}

async function main() {
  const { targetUrl } = parseArgs(process.argv.slice(2));
  const localOk = await runLocalPreflight();

  if (!targetUrl) {
    console.log('\nTips: Untuk langsung mengetes domain yang sudah di-hosting di Vercel, jalankan:');
    console.log('  npm run check:domain -- --url=https://domain-anda.com\n');
    process.exit(localOk ? 0 : 1);
  }

  const liveOk = await runLiveDomainCheck(targetUrl);
  console.log('');
  process.exit(localOk && liveOk ? 0 : 1);
}

main().catch((err) => {
  console.error('[PERLU CEK] Pemeriksaan domain gagal:', err?.message || err);
  process.exit(1);
});
