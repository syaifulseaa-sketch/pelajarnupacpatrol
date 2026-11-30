import { useState, type FormEvent } from 'react';
import {
  ArrowUp,
  ArrowUpRight,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Mail,
  MapPin,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { formatIndonesianDate, safeParseJson, sanitizeSafeUrl } from '../lib/wacana-utils.ts';
import type {
  AspirasiItem,
  PublicationCategory,
  SiteSettings,
} from '../types/wacana.ts';
import { DualLogo } from './SiteHeader.tsx';

export type FooterInfoTopic =
  | 'undangan'
  | 'kontak'
  | 'bantuan'
  | 'privasi'
  | 'tata-kelola';

export function AspirasiSection({
  onToast,
}: {
  onToast: (title: string, desc?: string, variant?: 'default' | 'error') => void;
}) {
  const [mode, setMode] = useState<'submit' | 'track'>('submit');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState('Literasi & Pendidikan');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedItem, setSubmittedItem] = useState<AspirasiItem | null>(null);

  const [trackCode, setTrackCode] = useState('');
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackedResult, setTrackedResult] = useState<Partial<AspirasiItem> | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (message.trim().length < 10) {
      onToast('Pesan terlalu singkat', 'Tuliskan aspirasi minimal 10 karakter.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/aspirasi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, category, message }),
      });
      const json = await safeParseJson<{ ok?: boolean; error?: string; item?: AspirasiItem }>(res);
      if (!res.ok || !json.ok || !json.item) {
        throw new Error(json.error || 'Gagal mengirim aspirasi.');
      }
      setSubmittedItem(json.item);
      setName('');
      setEmail('');
      setMessage('');
      onToast('Aspirasi tercatat', `Nomor lacak Anda: ${json.item.trackingCode}`);
    } catch (err) {
      onToast(
        'Gagal mengirim',
        err instanceof Error ? err.message : 'Terjadi kendala saat mengirim.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTrack(e: FormEvent) {
    e.preventDefault();
    if (!trackCode.trim()) return;
    setTrackingLoading(true);
    setTrackError(null);
    setTrackedResult(null);
    try {
      const res = await fetch(`/api/aspirasi/track/${encodeURIComponent(trackCode.trim())}`);
      const json = await safeParseJson<{
        ok?: boolean;
        error?: string;
        item?: Partial<AspirasiItem>;
      }>(res);
      if (!res.ok || !json.ok || !json.item) {
        throw new Error(json.error || 'Nomor lacak tidak ditemukan.');
      }
      setTrackedResult(json.item);
    } catch (err) {
      setTrackError(err instanceof Error ? err.message : 'Data tidak ditemukan.');
    } finally {
      setTrackingLoading(false);
    }
  }

  return (
    <section
      id="aspirasi"
      className="scroll-mt-28 sm:scroll-mt-36 border-t border-[var(--hairline)] bg-[var(--surface)]/55 py-9 sm:py-14 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-7 sm:gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6B183F] dark:text-[#D0A64B]">
              Aspirasi · Wadah Suara Pelajar
            </p>
            <h2 className="font-editorial mt-3 text-2xl font-bold text-[var(--foreground)] sm:text-4xl text-balance">
              Suara Anda menjadi catatan kami.
            </h2>
            <p className="mt-3 sm:mt-4 text-sm sm:text-base leading-relaxed text-[var(--muted-foreground)]">
              WACANA adalah wadah resmi bagi aspirasi pelajar, pengurus, dan masyarakat. Setiap pesan
              dicatat, diklasifikasikan, dan ditindaklanjuti sesuai ketentuan tata kelola
              organisasi.
            </p>

            <div className="mt-6 sm:mt-8 grid gap-3 sm:space-y-4 sm:block">
              <div className="wacana-card-3d rounded-2xl border p-4 sm:p-5">
                <p className="font-editorial text-base font-bold text-[var(--card-foreground)]">
                  Tata Kelola Data
                </p>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                  Data ditangani sesuai klasifikasi dan kebijakan privasi organisasi.
                </p>
              </div>
              <div className="wacana-card-3d rounded-2xl border p-4 sm:p-5">
                <p className="font-editorial text-base font-bold text-[var(--card-foreground)]">
                  Penindaklanjutan Tertib
                </p>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                  Setiap aspirasi diberi nomor lacak untuk diikuti perkembangannya.
                </p>
              </div>
            </div>
          </div>

          <div className="wacana-card-3d rounded-2xl border p-4 sm:p-8 lg:col-span-7">
            <div className="flex items-center gap-2 border-b border-[var(--hairline)] pb-4">
              <button
                type="button"
                onClick={() => setMode('submit')}
                className={`wacana-nav-3d rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 ${
                  mode === 'submit'
                    ? 'wacana-icon-glossy-gold border text-[#17131A]'
                    : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                }`}
              >
                Tulis Aspirasi
              </button>
              <button
                type="button"
                onClick={() => setMode('track')}
                className={`wacana-nav-3d rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 ${
                  mode === 'track'
                    ? 'wacana-icon-glossy-gold border text-[#17131A]'
                    : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                }`}
              >
                Lacak Status Aspirasi
              </button>
            </div>

            {mode === 'submit' ? (
              <div className="mt-6">
                {submittedItem && (
                  <div className="mb-6 rounded-xl border border-emerald-500/35 bg-emerald-950/20 p-4 text-sm">
                    <div className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Aspirasi Berhasil Dicatat</span>
                    </div>
                    <p className="mt-1.5 text-[var(--foreground)]">
                      Simpan nomor lacak Anda:{' '}
                      <strong className="font-mono-tabular text-[#801f35] dark:text-[#d6b56d]">
                        {submittedItem.trackingCode}
                      </strong>
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setTrackCode(submittedItem.trackingCode);
                        setMode('track');
                      }}
                      className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#801f35] dark:text-[#d6b56d] underline underline-offset-4"
                    >
                      <ClipboardCheck className="h-3.5 w-3.5" />
                      <span>Pantau status sekarang</span>
                    </button>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="aspirasi-name"
                        className="block text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted-foreground)]"
                      >
                        Nama Lengkap
                      </label>
                      <input
                        id="aspirasi-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Nama Anda"
                        className="mt-1.5 h-11 w-full rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-3.5 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/60 focus:border-[#d6b56d] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="aspirasi-email"
                        className="block text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted-foreground)]"
                      >
                        Email
                      </label>
                      <input
                        id="aspirasi-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nama@email.com"
                        className="mt-1.5 h-11 w-full rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-3.5 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/60 focus:border-[#d6b56d] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="aspirasi-category"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted-foreground)]"
                    >
                      Kategori Aspirasi
                    </label>
                    <select
                      id="aspirasi-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="mt-1.5 h-11 w-full rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-3.5 text-sm text-[var(--foreground)] focus:border-[#d6b56d] focus:outline-none"
                    >
                      <option value="Literasi & Pendidikan">Literasi & Pendidikan</option>
                      <option value="Kaderisasi">Kaderisasi</option>
                      <option value="Komunikasi & Media">Komunikasi & Media</option>
                      <option value="Program Kerja & Sosial">Program Kerja & Sosial</option>
                      <option value="Publikasi & Redaksi">Publikasi & Redaksi</option>
                      <option value="Saran Tata Kelola">Saran Tata Kelola</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="aspirasi-message"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted-foreground)]"
                    >
                      Pesan Aspirasi
                    </label>
                    <textarea
                      id="aspirasi-message"
                      required
                      rows={4}
                      maxLength={2000}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Sampaikan gagasan, pertanyaan, atau usulan Anda dengan jelas…"
                      className="mt-1.5 w-full rounded-lg border border-[var(--hairline)] bg-[var(--surface)] p-3.5 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/60 focus:border-[#d6b56d] focus:outline-none"
                    />
                    <div className="mt-1.5 flex items-center justify-between text-xs text-[var(--muted-foreground)] font-mono-tabular">
                      <span>Min. 10 karakter.</span>
                      <span>{message.length}/2000</span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="wacana-icon-glossy inline-flex w-full items-center justify-center gap-2 rounded-lg border px-5 py-3 text-xs font-bold uppercase tracking-[0.12em] text-[#FFFFFF] hover:text-[#D0A64B] disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Mengirim…</span>
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4 wacana-icon-shine" />
                        <span>Kirim Aspirasi</span>
                      </>
                    )}
                  </button>

                  <p className="text-xs text-[var(--muted-foreground)]">
                    Dengan mengirim, Anda menyetujui tata kelola data aspirasi publik PAC IPNU-IPPNU
                    Patrol.
                  </p>
                </form>
              </div>
            ) : (
              <div className="mt-6 space-y-5">
                <form onSubmit={handleTrack} className="flex flex-col gap-3 sm:flex-row">
                  <div className="flex-1">
                    <label htmlFor="track-code-input" className="sr-only">
                      Nomor Lacak Aspirasi
                    </label>
                    <input
                      id="track-code-input"
                      type="text"
                      value={trackCode}
                      onChange={(e) => setTrackCode(e.target.value)}
                      placeholder="Masukkan kode lacak (contoh: WAC-2026-0001)"
                      className="h-11 w-full rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-3.5 font-mono-tabular text-sm text-[var(--foreground)] focus:border-[#d6b56d] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={trackingLoading}
                    className="wacana-icon-glossy inline-flex h-11 items-center justify-center gap-2 rounded-lg border px-5 text-xs font-bold uppercase tracking-[0.12em] text-[#FFFFFF] hover:text-[#D0A64B] whitespace-nowrap shrink-0"
                  >
                    {trackingLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Search className="h-4 w-4 wacana-icon-shine" />
                    )}
                    <span>Periksa Status</span>
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--muted-foreground)]">
                  <span>Contoh kode lacak aktif:</span>
                  {['WAC-2026-0001', 'WAC-2026-0002'].map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setTrackCode(code)}
                      className="font-mono-tabular font-semibold text-[#801f35] hover:underline dark:text-[#d6b56d]"
                    >
                      {code}
                    </button>
                  ))}
                </div>

                {trackError && (
                  <div className="rounded-lg border border-rose-500/40 bg-rose-950/20 p-4 text-sm text-rose-600 dark:text-rose-300">
                    {trackError}
                  </div>
                )}

                {trackedResult && (
                  <div className="rounded-xl border border-[var(--hairline)] bg-[var(--surface)] p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] pb-3">
                      <span className="font-mono-tabular text-sm font-bold text-[#801f35] dark:text-[#d6b56d]">
                        {trackedResult.trackingCode}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Status: {trackedResult.status}</span>
                      </span>
                    </div>
                    <p className="mt-3 text-xs text-[var(--muted-foreground)]">
                      Kategori: <strong className="text-[var(--foreground)]">{trackedResult.category}</strong>
                      {trackedResult.updatedAt ? ` · Diperbarui ${formatIndonesianDate(trackedResult.updatedAt)}` : ''}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--foreground)]">
                      {trackedResult.adminNote}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function SiteFooter({
  settings,
  onNavigateSection,
  onSelectCategory,
  onOpenCalendar,
  onOpenStructure,
  onOpenInfoModal,
}: {
  settings: SiteSettings;
  onNavigateSection: (sectionId: string) => void;
  onSelectCategory: (cat: 'Semua' | PublicationCategory) => void;
  onOpenCalendar: () => void;
  onOpenStructure: () => void;
  onOpenInfoModal: (topic: FooterInfoTopic) => void;
}) {
  return (
    <footer className="border-t border-[#D0A64B]/25 bg-[#17131A] text-[#FFFFFF]">
      <div className="mx-auto max-w-7xl px-4 pt-10 pb-20 sm:px-6 sm:py-12 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <DualLogo size={42} />
              <div>
                <span className="wacana-wordmark-3d font-editorial text-xl font-extrabold tracking-[0.06em]">
                  {settings.siteName}
                </span>
                <p className="font-mono-tabular text-[11px] text-[#FFFFFF]/65">
                  {settings.established}
                </p>
              </div>
            </div>
            <p className="font-editorial text-base italic text-[#D0A64B]">{settings.slogan}</p>
            <p className="text-sm text-[#FFFFFF]/75">{settings.acronym}</p>

            <div className="space-y-2 pt-2 text-xs text-[#FFFFFF]/75">
              <a
                href={`mailto:${settings.email}`}
                className="flex items-center gap-2 hover:text-[#D0A64B]"
              >
                <Mail className="h-3.5 w-3.5 text-[#D0A64B] wacana-icon-shine" />
                <span>{settings.email}</span>
              </a>
              <p className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-[#D0A64B] wacana-icon-shine" />
                <span>{settings.region}</span>
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 text-[#D0A64B] wacana-icon-shine" />
                <span>Identitas Resmi {settings.orgName}</span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#D0A64B]">
                Publikasi
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#FFFFFF]/80">
                {(['Berita', 'Opini', 'Pendidikan', 'Kaderisasi', 'Komunikasi', 'Dokumentasi'] as PublicationCategory[]).map(
                  (cat) => (
                    <li key={cat}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectCategory(cat);
                          onNavigateSection('#publikasi');
                        }}
                        className="hover:text-[#D0A64B] transition-colors text-left"
                      >
                        {cat}
                      </button>
                    </li>
                  )
                )}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#D0A64B]">
                Organisasi
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#FFFFFF]/80">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('#profil')}
                    className="hover:text-[#D0A64B] transition-colors text-left"
                  >
                    Profil PAC
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('#profil')}
                    className="hover:text-[#D0A64B] transition-colors text-left"
                  >
                    Visi & Misi
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenStructure}
                    className="hover:text-[#D0A64B] transition-colors text-left"
                  >
                    Struktur Pengurus
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenCalendar}
                    className="hover:text-[#D0A64B] transition-colors text-left"
                  >
                    Agenda & Kalender
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCategory('Dokumentasi');
                      onNavigateSection('#publikasi');
                    }}
                    className="hover:text-[#D0A64B] transition-colors text-left"
                  >
                    Arsip
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#D0A64B]">
                Ekosistem
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#FFFFFF]/80">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('#beranda')}
                    className="hover:text-[#D0A64B] transition-colors text-left"
                  >
                    WACANA
                  </button>
                </li>
                <li>
                  <a
                    href={sanitizeSafeUrl(settings.portalSopatraUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-[#D0A64B] transition-colors"
                  >
                    <span>SIPATRA</span>
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-70" />
                  </a>
                </li>
                <li>
                  <a
                    href={sanitizeSafeUrl(settings.portalPendaftaranUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-[#D0A64B] transition-colors"
                  >
                    <span>Portal Pendaftaran</span>
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-70" />
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('#pengetahuan')}
                    className="hover:text-[#D0A64B] transition-colors text-left"
                  >
                    Pusat Pengetahuan
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#D0A64B]">
                Layanan
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#FFFFFF]/80">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('#aspirasi')}
                    className="hover:text-[#D0A64B] transition-colors text-left"
                  >
                    Aspirasi
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenInfoModal('undangan')}
                    className="hover:text-[#D0A64B] transition-colors text-left"
                  >
                    Undangan Publik
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenInfoModal('kontak')}
                    className="hover:text-[#D0A64B] transition-colors text-left"
                  >
                    Kontak Resmi
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenInfoModal('bantuan')}
                    className="hover:text-[#D0A64B] transition-colors text-left"
                  >
                    Bantuan
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-y border-[#D0A64B]/20 py-4 text-xs text-[#FFFFFF]/75 sm:flex-row sm:items-center sm:justify-between">
          <span className="font-semibold uppercase tracking-[0.16em] text-[#D0A64B]">
            Hybrid Integrated Digital Ecosystem
          </span>
          <span>WACANA / SIPATRA / Portal Pendaftaran</span>
        </div>

        <div className="mt-6 flex flex-col gap-3 text-xs text-[#FFFFFF]/65 sm:flex-row sm:items-center sm:justify-between">
          <p>{settings.copyright}</p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenInfoModal('privasi')}
              className="hover:text-[#D0A64B]"
            >
              Kebijakan Privasi
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onOpenInfoModal('tata-kelola')}
              className="hover:text-[#D0A64B]"
            >
              Tata Kelola Data
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onOpenInfoModal('bantuan')}
              className="hover:text-[#D0A64B]"
            >
              Dokumentasi
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function BackToTopButton({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Kembali ke atas"
      className="wacana-icon-glossy fixed right-4 bottom-4 sm:right-5 sm:bottom-5 z-30 flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border text-[#D0A64B] shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D0A64B]"
    >
      <ArrowUp className="h-4 w-4 wacana-icon-shine" />
    </button>
  );
}
