import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  MapPin,
  Search,
  Users,
  X,
} from 'lucide-react';
import {
  formatIndonesianDate,
  formatReadCount,
  sanitizeSafeUrl,
  searchWacanaContent,
} from '../lib/wacana-utils.ts';
import type {
  AgendaItem,
  BidangPillar,
  KnowledgeRepository,
  Leader,
  Publication,
  SiteSettings,
  TickerItem,
} from '../types/wacana.ts';
import type { FooterInfoTopic } from './AspirasiAndFooter.tsx';
export { ArticleReaderModal } from './ArticleReaderModal.tsx';

function useModalEscape(isOpen: boolean, onClose: () => void) {
  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);
}

export function SearchModal({
  open,
  onClose,
  publications,
  agendas,
  leaders,
  repositories,
  ticker,
  onSelectPublication,
  onSelectAgenda,
  onSelectRepository,
}: {
  open: boolean;
  onClose: () => void;
  publications: Publication[];
  agendas: AgendaItem[];
  leaders: Leader[];
  repositories: KnowledgeRepository[];
  ticker: TickerItem[];
  onSelectPublication: (pub: Publication) => void;
  onSelectAgenda: (agenda: AgendaItem) => void;
  onSelectRepository: (repo: KnowledgeRepository) => void;
}) {
  const [query, setQuery] = useState('');

  useModalEscape(open, onClose);

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  if (!open) return null;

  const results = searchWacanaContent(
    query,
    { publications, agendas, leaders, repositories, ticker },
    false
  );

  const totalMatches =
    results.publications.length +
    results.agendas.length +
    results.leaders.length +
    results.repositories.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-16 sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label="Telusuri WACANA"
    >
      <div className="fixed inset-0 bg-[#17131A]/75 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 w-full max-w-2xl overflow-hidden rounded-xl border border-[#D0A64B]/35 bg-[#17131A] text-[#FFFFFF] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#D0A64B]/20 bg-[#221824] px-5 py-4">
          <h2 className="font-editorial text-lg font-bold text-[#D0A64B]">Telusuri WACANA</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pencarian"
            className="flex h-8 w-8 items-center justify-center rounded-md border text-[#FFFFFF]/80 wacana-icon-glossy hover:text-[#D0A64B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#D0A64B] wacana-icon-shine" />
            <label htmlFor="global-search-input" className="sr-only">
              Kata kunci pencarian
            </label>
            <input
              id="global-search-input"
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Berita, opini, agenda, pengurus, atau dokumen…"
              className="h-11 w-full rounded-lg border border-[#D0A64B]/30 bg-[#221824] pl-10 pr-4 text-sm text-[#FFFFFF] placeholder:text-[#FFFFFF]/50 focus:border-[#D0A64B] focus:outline-none"
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#FFFFFF]/60">Cepat:</span>
            {['MAKESTA', 'Kaderisasi', 'Literasi', 'Bedah Buku', 'Opini'].map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => setQuery(term)}
                className="rounded-md border border-[#D0A64B]/28 bg-[#541344]/65 px-2.5 py-1 text-xs font-medium text-[#FFFFFF]/90 transition-colors hover:border-[#D0A64B] hover:text-[#D0A64B]"
              >
                {term}
              </button>
            ))}
          </div>

          <div className="mt-5 max-h-[55vh] space-y-5 overflow-y-auto pr-1 scroll-soft">
            {totalMatches === 0 ? (
              <div className="rounded-lg border border-[#D0A64B]/18 bg-[#221824] p-8 text-center">
                <p className="text-sm text-[#FFFFFF]/75">
                  Tidak ada hasil yang cocok untuk “{query}”.
                </p>
              </div>
            ) : (
              <>
                {results.publications.length > 0 && (
                  <div>
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#D0A64B]">
                      Publikasi ({results.publications.length})
                    </p>
                    <ul className="space-y-2">
                      {results.publications.map((pub) => (
                        <li key={pub.id}>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onSelectPublication(pub);
                            }}
                            className="flex w-full items-start justify-between gap-3 rounded-lg border border-[#D0A64B]/18 bg-[#221824] px-4 py-3 text-left transition-colors hover:border-[#D0A64B]/60 hover:bg-[#541344]/35"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#D0A64B]">
                                <span>
                                  {pub.category} · {formatIndonesianDate(pub.publishedAt)}
                                </span>
                                <span className="inline-flex items-center gap-1 font-mono-tabular lowercase text-[#DCD0D9]">
                                  <Eye className="h-3 w-3 text-[#D0A64B]" />
                                  {formatReadCount(pub.readCount, 'views')}
                                </span>
                              </div>
                              <p className="mt-0.5 text-sm font-semibold text-[#FFFFFF]">
                                {pub.title}
                              </p>
                            </div>
                            <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-[#D0A64B]" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {results.agendas.length > 0 && (
                  <div>
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#D0A64B]">
                      Agenda ({results.agendas.length})
                    </p>
                    <ul className="space-y-2">
                      {results.agendas.map((ag) => (
                        <li key={ag.id}>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onSelectAgenda(ag);
                            }}
                            className="flex w-full items-start justify-between gap-3 rounded-lg border border-[#D0A64B]/15 bg-[#221626] px-4 py-3 text-left transition-colors hover:border-[#D0A64B]/50"
                          >
                            <div>
                              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#D0A64B]">
                                {ag.date} · {ag.location}
                              </span>
                              <p className="mt-0.5 text-sm font-semibold text-[#FFFFFF]">
                                {ag.title}
                              </p>
                            </div>
                            <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-[#D0A64B]" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {results.repositories.length > 0 && (
                  <div>
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#D0A64B]">
                      Pusat Pengetahuan ({results.repositories.length})
                    </p>
                    <ul className="space-y-2">
                      {results.repositories.map((repo) => (
                        <li key={repo.id}>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onSelectRepository(repo);
                            }}
                            className="flex w-full items-start justify-between gap-3 rounded-lg border border-[#D0A64B]/15 bg-[#221626] px-4 py-3 text-left transition-colors hover:border-[#D0A64B]/50"
                          >
                            <div>
                              <span className="font-mono-tabular text-[11px] font-semibold text-[#D0A64B]">
                                {repo.number} · {repo.totalEntries} entri
                              </span>
                              <p className="mt-0.5 text-sm font-semibold text-[#FFFFFF]">
                                {repo.title}
                              </p>
                            </div>
                            <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-[#D0A64B]" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AgendaModal({
  agenda,
  allAgendas,
  showCalendar,
  settings,
  onSelectAgenda,
  onClose,
}: {
  agenda: AgendaItem | null;
  allAgendas: AgendaItem[];
  showCalendar: boolean;
  settings: SiteSettings;
  onSelectAgenda: (a: AgendaItem) => void;
  onClose: () => void;
}) {
  const [filterType, setFilterType] = useState('Semua');

  useModalEscape(showCalendar || Boolean(agenda), onClose);

  if (!showCalendar && !agenda) return null;

  const types = ['Semua', ...Array.from(new Set(allAgendas.map((a) => a.type)))];
  const filteredAgendas =
    filterType === 'Semua' ? allAgendas : allAgendas.filter((a) => a.type === filterType);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={agenda ? agenda.title : 'Kalender Lengkap Organisasi'}
    >
      <div className="fixed inset-0 bg-[#17131A]/75 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#D0A64B]/35 bg-[var(--card)] text-[var(--card-foreground)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--hairline)] bg-[#17131A] px-5 py-4 sm:px-6 text-[#FFFFFF]">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#D0A64B]">
            <CalendarDays className="h-4 w-4 wacana-icon-shine" />
            <span>{agenda ? `Agenda · ${agenda.type}` : 'Kalender Organisasi Lengkap'}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup agenda"
            className="wacana-icon-glossy flex h-8 w-8 items-center justify-center rounded-md border text-[#FFFFFF] hover:text-[#D0A64B]"
          >
            <X className="h-4 w-4 wacana-icon-shine" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 scroll-soft">
          {agenda ? (
            <div className="space-y-6">
              <div>
                <h2 className="font-editorial text-2xl font-bold text-[var(--card-foreground)]">
                  {agenda.title}
                </h2>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-[var(--muted-foreground)]">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="h-4 w-4 text-[#541344] dark:text-[#D0A64B]" />
                    {agenda.date}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                    <Clock className="h-4 w-4 text-[#541344] dark:text-[#D0A64B]" />
                    {agenda.time} WIB
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-[#541344] dark:text-[#D0A64B]" />
                    {agenda.location}
                  </span>
                </div>
              </div>

              <p className="text-base leading-relaxed text-[var(--card-foreground)]">
                {agenda.description}
              </p>

              {agenda.requirements && agenda.requirements.length > 0 && (
                <div className="rounded-xl border border-[var(--hairline)] bg-[var(--surface)] p-5">
                  <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#541344] dark:text-[#D0A64B]">
                    Ketentuan Peserta
                  </h3>
                  <ul className="mt-3 space-y-2 text-sm text-[var(--foreground)]">
                    {agenda.requirements.map((req, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#541344] dark:text-[#D0A64B]" />
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-5">
                <a
                  href={sanitizeSafeUrl(agenda.registrationUrl || settings.portalPendaftaranUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#541344] px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-[#FFFFFF] hover:bg-[#6B183F] dark:bg-[#D0A64B] dark:text-[#17131A]"
                >
                  <span>Daftar via Portal Pendaftaran</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  onClick={() => onSelectAgenda(null as unknown as AgendaItem)}
                  className="text-xs font-semibold text-[#541344] hover:underline dark:text-[#D0A64B]"
                >
                  Lihat Semua Jadwal →
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                {types.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setFilterType(t)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      filterType === t
                        ? 'bg-[#541344] text-[#FFFFFF] hover:bg-[#6B183F] dark:bg-[#D0A64B] dark:text-[#17131A]'
                        : 'border border-[var(--hairline)] text-[var(--muted-foreground)]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div className="space-y-3">
                {filteredAgendas.map((ag) => (
                  <button
                    key={ag.id}
                    type="button"
                    onClick={() => onSelectAgenda(ag)}
                    className="flex w-full items-center justify-between gap-4 rounded-xl border border-[var(--hairline)] bg-[var(--surface)] p-4 text-left transition-colors hover:border-[#D0A64B]"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex w-14 shrink-0 flex-col items-center rounded-lg bg-[#17131A] py-2 text-[#FFFFFF]">
                        <span className="font-mono-tabular text-lg font-bold text-[#D0A64B]">
                          {ag.day}
                        </span>
                        <span className="text-[10px] font-semibold uppercase">{ag.month}</span>
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#541344] dark:text-[#D0A64B]">
                          {ag.type} · {ag.time} WIB
                        </p>
                        <p className="font-editorial mt-0.5 text-base font-bold text-[var(--foreground)]">
                          {ag.title}
                        </p>
                        <p className="text-xs text-[var(--muted-foreground)]">{ag.location}</p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#541344] dark:text-[#D0A64B]" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function KnowledgeModal({
  repository,
  onClose,
}: {
  repository: KnowledgeRepository | null;
  onClose: () => void;
}) {
  useModalEscape(Boolean(repository), onClose);

  if (!repository) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={repository.title}
    >
      <div className="fixed inset-0 bg-[#17131A]/75 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#D0A64B]/35 bg-[var(--card)] text-[var(--card-foreground)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--hairline)] bg-[#17131A] px-5 py-4 sm:px-6 text-[#FFFFFF]">
          <div>
            <p className="font-mono-tabular text-xs font-semibold text-[#D0A64B]">
              Pusat Pengetahuan · {repository.number} ({repository.totalEntries} entri)
            </p>
            <h2 className="font-editorial text-xl font-bold">{repository.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup repositori"
            className="wacana-icon-glossy flex h-8 w-8 items-center justify-center rounded-md border text-[#FFFFFF] hover:text-[#D0A64B]"
          >
            <X className="h-4 w-4 wacana-icon-shine" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-5 scroll-soft wacana-prose-hd">
          <p className="wacana-card-excerpt-hd text-sm text-[var(--muted-foreground)]">
            {repository.description}
          </p>

          <div className="space-y-4">
            {repository.entries.map((entry) => (
              <article
                key={entry.id}
                className="rounded-xl border border-[var(--hairline)] bg-[var(--surface)] p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular text-[#541344] dark:text-[#E6C77C]">
                  <span className="font-semibold">{entry.code}</span>
                  <span className="text-[var(--muted-foreground)]">{entry.updatedAt}</span>
                </div>
                <h3 className="wacana-article-title-hd mt-2 text-lg font-bold leading-[1.3] text-[var(--foreground)]">
                  {entry.title}
                </h3>
                <p className="wacana-article-lead-hd mt-1.5 text-xs font-medium text-[var(--muted-foreground)]">
                  {entry.summary}
                </p>
                <p className="wacana-article-prose-hd mt-3.5 text-[15px] text-[var(--foreground)]">
                  {entry.content}
                </p>
                <p className="mt-3.5 text-xs text-[var(--muted-foreground)]">
                  Penyusun: {entry.author}
                </p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function StructureModal({
  open,
  leaders,
  onClose,
}: {
  open: boolean;
  leaders: Leader[];
  onClose: () => void;
}) {
  useModalEscape(open, onClose);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Struktur Pengurus Lengkap"
    >
      <div className="fixed inset-0 bg-[#17131A]/75 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#D0A64B]/35 bg-[var(--card)] text-[var(--card-foreground)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--hairline)] bg-[#17131A] px-5 py-4 sm:px-6 text-[#FFFFFF]">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#D0A64B]">
            <Users className="h-4 w-4 wacana-icon-shine" />
            <span>Struktur Pengurus Lengkap · Periode 2025-2026</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup struktur pengurus"
            className="wacana-icon-glossy flex h-8 w-8 items-center justify-center rounded-md border text-[#FFFFFF] hover:text-[#D0A64B]"
          >
            <X className="h-4 w-4 wacana-icon-shine" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 grid gap-4 sm:grid-cols-2 scroll-soft">
          {leaders.map((leader) => (
            <article
              key={leader.id}
              className="rounded-xl border border-[var(--hairline)] bg-[var(--surface)] p-5"
            >
              <div className="flex items-start gap-3.5">
                <div className="wacana-icon-glossy font-editorial flex h-12 w-12 shrink-0 items-center justify-center rounded-full border text-sm font-bold text-[#D0A64B]">
                  {leader.initials}
                </div>
                <div>
                  <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.12em] text-[#541344] dark:text-[#D0A64B]">
                    {leader.affiliation} · {leader.period}
                  </p>
                  <h3 className="font-editorial text-lg font-bold text-[var(--foreground)]">
                    {leader.name}
                  </h3>
                  <p className="text-xs font-semibold text-[var(--muted-foreground)]">
                    {leader.role}
                  </p>
                  <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                    Bidang: {leader.bidang}
                  </p>
                </div>
              </div>
              {leader.bio && (
                <p className="mt-3 border-t border-[var(--hairline)] pt-3 text-sm leading-relaxed text-[var(--foreground)]">
                  {leader.bio}
                </p>
              )}
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

export function InfoModal({
  topic,
  settings,
  onClose,
}: {
  topic: FooterInfoTopic | null;
  settings: SiteSettings;
  onClose: () => void;
}) {
  useModalEscape(Boolean(topic), onClose);

  if (!topic) return null;

  const contentMap: Record<FooterInfoTopic, { title: string; sections: Array<{ h: string; p: string }> }> = {
    undangan: {
      title: 'Undangan Publik & Kerja Sama Kegiatan',
      sections: [
        {
          h: 'Prosedur Pengajuan Undangan',
          p: `Pimpinan Ranting, Komisariat Sekolah, maupun instansi mitra di wilayah Kecamatan Patrol dapat mengirimkan surat undangan resmi melalui email ${settings.email} atau melalui sistem persuratan SIPATRA minimal H-5 sebelum pelaksanaan.`,
        },
        {
          h: 'Liputan Media WACANA',
          p: 'Setiap kegiatan kaderisasi, literasi, atau aksi sosial pelajar dapat mengajukan peliputan redaksi agar terdokumentasi di arsip publikasi WACANA.',
        },
      ],
    },
    kontak: {
      title: 'Kontak Resmi Organisasi',
      sections: [
        {
          h: 'Sekretariat & Redaksi',
          p: `${settings.orgName} — ${settings.region}. Email resmi: ${settings.email}.`,
        },
        {
          h: 'Kanal Media Sosial',
          p: `Instagram: ${settings.socialInstagram} · YouTube: ${settings.socialYouTube}.`,
        },
      ],
    },
    bantuan: {
      title: 'Dokumentasi & Pusat Bantuan WACANA',
      sections: [
        {
          h: 'Cara Menggunakan Portal',
          p: 'Gunakan bilah pencarian di bagian atas untuk menemukan berita, agenda, dan panduan kaderisasi. Gunakan menu Aspirasi untuk mengirim masukan serta memantau nomor lacak Anda.',
        },
        {
          h: 'Ekosistem Layanan Terpisah',
          p: 'Untuk persuratan internal dan administrasi kas pengurus, akses SIPATRA. Untuk mendaftar sebagai peserta MAKESTA atau lomba pelajar, akses Portal Pendaftaran.',
        },
      ],
    },
    privasi: {
      title: 'Kebijakan Privasi',
      sections: [
        {
          h: 'Perlindungan Data Pengirim Aspirasi',
          p: 'Nama dan alamat email yang dikirimkan melalui formulir aspirasi hanya digunakan oleh pengurus yang berwenang untuk keperluan klasifikasi dan tindak lanjut.',
        },
        {
          h: 'Keamanan Sesi',
          p: 'Akses konsol redaksi dilindungi enkripsi kata sandi acak (scrypt) dan token sesi terverifikasi server tanpa penyimpanan kredensial pada peramban.',
        },
      ],
    },
    'tata-kelola': {
      title: 'Tata Kelola Data & Arsitektur Hybrid',
      sections: [
        {
          h: 'Isolasi Domain Data',
          p: 'WACANA hanya menayangkan informasi publik, publikasi, agenda terbuka, dan pusat pengetahuan. Data keuangan dan arsip internal dikelola terpisah pada SIPATRA.',
        },
        {
          h: 'Audit & Akuntabilitas',
          p: 'Seluruh perubahan konten redaksi, pengubahan kata sandi, dan penindaklanjutan aspirasi dicatat secara kronologis dalam Audit Log organisasi.',
        },
      ],
    },
  };

  const doc = contentMap[topic];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={doc.title}
    >
      <div className="fixed inset-0 bg-[#17131A]/75 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-xl border border-[#D0A64B]/35 bg-[var(--card)] text-[var(--card-foreground)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--hairline)] bg-[#17131A] px-5 py-4 sm:px-6 text-[#FFFFFF]">
          <h2 className="font-editorial text-lg font-bold text-[#D0A64B]">{doc.title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="wacana-icon-glossy flex h-8 w-8 items-center justify-center rounded-md border text-[#FFFFFF] hover:text-[#D0A64B]"
          >
            <X className="h-4 w-4 wacana-icon-shine" />
          </button>
        </div>
        <div className="space-y-5 p-6">
          {doc.sections.map((sec) => (
            <div key={sec.h}>
              <h3 className="font-editorial text-base font-bold text-[#541344] dark:text-[#D0A64B]">
                {sec.h}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--card-foreground)]">
                {sec.p}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function BidangModal({
  bidang,
  publications,
  agendas,
  onSelectPublication,
  onSelectAgenda,
  onTriggerAction,
  onClose,
}: {
  bidang: BidangPillar | null;
  publications: Publication[];
  agendas: AgendaItem[];
  onSelectPublication: (pub: Publication) => void;
  onSelectAgenda: (agenda: AgendaItem) => void;
  onTriggerAction: (bidang: BidangPillar) => void;
  onClose: () => void;
}) {
  useModalEscape(Boolean(bidang), onClose);

  if (!bidang) return null;

  const matchedPubs = publications.filter((pub) => {
    const haystack = `${pub.category} ${pub.kicker} ${pub.title} ${pub.excerpt}`.toLowerCase();
    return bidang.keywords.some((kw) => haystack.includes(kw.toLowerCase()));
  }).slice(0, 3);

  const matchedAgendas = agendas.filter((ag) => {
    const haystack = `${ag.type} ${ag.title} ${ag.description}`.toLowerCase();
    return bidang.keywords.some((kw) => haystack.includes(kw.toLowerCase()));
  }).slice(0, 2);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Detail Bidang ${bidang.title}`}
    >
      <div className="fixed inset-0 bg-[#17131A]/75 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#D0A64B]/35 bg-[var(--card)] text-[var(--card-foreground)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--hairline)] bg-[#17131A] px-5 py-4 sm:px-6 text-[#FFFFFF]">
          <div>
            <p className="font-mono-tabular text-xs font-semibold uppercase tracking-[0.14em] text-[#D0A64B]">
              Bidang {bidang.num} · {bidang.coordinator}
            </p>
            <h2 className="font-editorial mt-0.5 text-xl font-bold">{bidang.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail bidang"
            className="wacana-icon-glossy flex h-8 w-8 items-center justify-center rounded-md border text-[#FFFFFF] hover:text-[#D0A64B]"
          >
            <X className="h-4 w-4 wacana-icon-shine" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 sm:p-6 space-y-6 scroll-soft">
          <p className="text-sm sm:text-base leading-relaxed text-[var(--foreground)]">
            {bidang.desc}
          </p>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#541344] dark:text-[#D0A64B]">
              Program Kerja & Realisasi
            </h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {bidang.activities.map((act) => (
                <div
                  key={act.title}
                  className="rounded-xl border border-[var(--hairline)] bg-[var(--surface)] p-4"
                >
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#541344] dark:text-[#D0A64B]" />
                    <p className="text-xs font-bold text-[var(--foreground)]">{act.title}</p>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--muted-foreground)]">
                    {act.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {matchedPubs.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#541344] dark:text-[#D0A64B]">
                Publikasi Terkait ({matchedPubs.length})
              </h3>
              <ul className="mt-2.5 space-y-2">
                {matchedPubs.map((pub) => (
                  <li key={pub.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectPublication(pub);
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-4 py-3 text-left transition-colors hover:border-[#D0A64B]"
                    >
                      <div className="min-w-0">
                        <span className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.12em] text-[#541344] dark:text-[#D0A64B]">
                          {pub.kicker} · {formatIndonesianDate(pub.publishedAt)}
                        </span>
                        <p className="mt-0.5 truncate text-sm font-semibold text-[var(--foreground)]">
                          {pub.title}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-[#541344] dark:text-[#D0A64B]" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {matchedAgendas.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#541344] dark:text-[#D0A64B]">
                Agenda Bidang ({matchedAgendas.length})
              </h3>
              <ul className="mt-2.5 space-y-2">
                {matchedAgendas.map((ag) => (
                  <li key={ag.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectAgenda(ag);
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-4 py-3 text-left transition-colors hover:border-[#D0A64B]"
                    >
                      <div className="min-w-0">
                        <span className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.12em] text-[#541344] dark:text-[#D0A64B]">
                          {ag.date} · {ag.location}
                        </span>
                        <p className="mt-0.5 truncate text-sm font-semibold text-[var(--foreground)]">
                          {ag.title}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-[#541344] dark:text-[#D0A64B]" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-4">
            <span className="text-xs font-medium text-[var(--muted-foreground)]">
              {bidang.outcomes}
            </span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onTriggerAction(bidang);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-[#541344] px-4 py-2 text-xs font-bold uppercase tracking-[0.1em] text-[#FFFFFF] hover:bg-[#6B183F] dark:bg-[#D0A64B] dark:text-[#17131A]"
            >
              <span>{bidang.ctaLabel}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
