import {
  ArrowRight,
  ArrowUpRight,
  BookMarked,
  CalendarDays,
  CheckCircle2,
  Clock,
  Layers,
  MapPin,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { sanitizeSafeUrl } from '../lib/wacana-utils.ts';
import type {
  AgendaItem,
  EditorialBlock,
  KnowledgeRepository,
  Leader,
  SiteSettings,
} from '../types/wacana.ts';

function blockVal(blocks: Record<string, EditorialBlock>, key: string, fallback: string): string {
  return blocks[key]?.value || fallback;
}

export function AgendaSection({
  agendas,
  onSelectAgenda,
  onOpenCalendar,
}: {
  agendas: AgendaItem[];
  onSelectAgenda: (agenda: AgendaItem) => void;
  onOpenCalendar: () => void;
}) {
  return (
    <section
      id="agenda"
      className="scroll-mt-28 sm:scroll-mt-36 mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:py-20"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6B183F] dark:text-[#D0A64B]">
            Agenda · Kalender Organisasi
          </p>
          <h2 className="font-editorial mt-3 text-2xl font-bold text-[var(--foreground)] sm:text-4xl text-balance">
            Agenda resmi: dari kaderisasi, literasi, hingga dialog.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[var(--muted-foreground)]">
            Jadwal kegiatan PAC IPNU-IPPNU Kecamatan Patrol yang terkoordinasi, terdokumentasi,
            dan dapat diikuti sesuai ketentuan panitia.
          </p>
        </div>
        <span className="font-mono-tabular text-xs font-medium text-[var(--muted-foreground)]">
          Periode Desember 2025 — Januari 2026
        </span>
      </div>

      <div className="mt-7 sm:mt-10 grid gap-4 sm:gap-5 md:grid-cols-2">
        {agendas.map((agenda) => {
          const isOpen = agenda.status === 'open';
          const statusLabel =
            agenda.status === 'open'
              ? 'Pendaftaran Dibuka'
              : agenda.status === 'completed'
                ? 'Selesai'
                : 'Segera';

          return (
            <article
              key={agenda.id}
              className="wacana-card-3d group flex flex-col justify-between gap-4 sm:gap-5 rounded-2xl border p-4 sm:p-6 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-4">
                <div className="wacana-icon-glossy flex w-16 shrink-0 flex-col items-center justify-center rounded-lg border py-2.5 text-[#FFFFFF]">
                  <span className="font-mono-tabular text-2xl font-bold leading-none text-[#D0A64B]">
                    {agenda.day}
                  </span>
                  <span className="mt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FFFFFF]/85">
                    {agenda.month}
                  </span>
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--muted-foreground)]">
                    <span className="font-semibold uppercase tracking-[0.12em] text-[#6B183F] dark:text-[#D0A64B]">
                      {agenda.type}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{agenda.time} WIB</span>
                  </div>

                  <h3 className="font-editorial mt-1.5 text-lg font-bold text-[var(--card-foreground)]">
                    {agenda.title}
                  </h3>

                  <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#6B183F] dark:text-[#D0A64B] wacana-icon-shine" />
                    <span>{agenda.location}</span>
                  </p>
                </div>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 border-t sm:border-t-0 pt-4 sm:pt-0 border-[var(--hairline)] shrink-0">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                    isOpen
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-[var(--muted-foreground)]'
                  }`}
                >
                  {isOpen ? (
                    <CheckCircle2 className="h-3.5 w-3.5 wacana-icon-shine" />
                  ) : (
                    <Clock className="h-3.5 w-3.5 wacana-icon-shine" />
                  )}
                  <span>{statusLabel}</span>
                </span>

                <button
                  type="button"
                  onClick={() => onSelectAgenda(agenda)}
                  className="wacana-nav-3d inline-flex items-center gap-1.5 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--foreground)] hover:border-[#D0A64B] hover:text-[#6B183F] dark:hover:text-[#D0A64B] whitespace-nowrap shrink-0"
                >
                  <span>Detail</span>
                  <ArrowRight className="h-3.5 w-3.5 wacana-icon-shine" />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <div className="mt-8 flex flex-col gap-3 border-t border-[var(--hairline)] pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-[var(--muted-foreground)]">
          Seluruh agenda mengikuti zona waktu WIB (Asia/Jakarta).
        </p>
        <button
          type="button"
          onClick={onOpenCalendar}
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#6B183F] hover:underline underline-offset-4 dark:text-[#D0A64B] whitespace-nowrap shrink-0"
        >
          <CalendarDays className="h-4 w-4 wacana-icon-shine" />
          <span>Kalender Lengkap →</span>
        </button>
      </div>
    </section>
  );
}

export function ProfileSection({
  settings,
  blocks,
  leaders,
}: {
  settings: SiteSettings;
  blocks: Record<string, EditorialBlock>;
  leaders: Leader[];
}) {
  const ketuaList = leaders.filter(
    (l) =>
      l.role.toLowerCase().includes('ketua pac ipnu') ||
      l.role.toLowerCase().includes('ketua pac ippnu')
  );

  const misiItems = [
    blockVal(blocks, 'misi.1', 'Menjadi pusat informasi, publikasi, pemikiran, aspirasi, dan dokumentasi resmi organisasi.'),
    blockVal(blocks, 'misi.2', 'Membangun infrastruktur digital yang beridentitas, berarsitektur matang, dan berdaya tahan.'),
    blockVal(blocks, 'misi.3', 'Menyediakan mesin publikasi profesional dan sistem administrasi digital yang terintegrasi.'),
    blockVal(blocks, 'misi.4', 'Menerapkan perlindungan data yang ketat, pembagian akses yang jelas, dan performa tinggi.'),
    blockVal(blocks, 'misi.5', 'Memastikan sistem mudah dikembangkan, dipelihara, dan diwariskan kepada kepengurusan berikutnya.'),
  ];

  return (
    <section
      id="profil"
      className="scroll-mt-28 sm:scroll-mt-36 border-y border-[var(--hairline)] bg-[var(--surface)]/55 py-10 sm:py-14 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6B183F] dark:text-[#D0A64B]">
            {blockVal(blocks, 'profile.kicker', 'Profil · Identitas Organisasi')}
          </p>
          <h2 className="font-editorial mt-3 text-2xl font-bold text-[var(--foreground)] sm:text-4xl text-balance">
            {blockVal(
              blocks,
              'profile.title',
              'Sebuah institusi digital yang berakar dan berpandangan jauh.'
            )}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[var(--muted-foreground)]">
            {blockVal(
              blocks,
              'profile.intro',
              'WACANA adalah pintu resmi menuju PAC IPNU-IPPNU Kecamatan Patrol — organisasi pelajar Nahdlatul Ulama yang menempatkan pemikiran, aspirasi, dan aksi sebagai pusat pergerakan.'
            )}
          </p>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="wacana-card-3d rounded-2xl border p-6 sm:p-8">
              <h3 className="font-editorial text-xl font-bold text-[#6B183F] dark:text-[#D0A64B]">
                Visi
              </h3>
              <p className="mt-3 text-base leading-relaxed text-[var(--card-foreground)]">
                {blockVal(
                  blocks,
                  'visi.body',
                  'Menjadi platform digital resmi PAC IPNU-IPPNU Kecamatan Patrol dengan kualitas desain, arsitektur, pengalaman pengguna, keamanan, dan pengelolaan yang layak menjadi referensi digital organisasi tingkat nasional.'
                )}
              </p>
            </div>

            <div className="wacana-card-3d rounded-2xl border p-6 sm:p-8">
              <h3 className="font-editorial text-xl font-bold text-[#6B183F] dark:text-[#D0A64B]">
                Misi
              </h3>
              <ol className="mt-4 space-y-3.5">
                {misiItems.map((misi, idx) => (
                  <li key={idx} className="flex items-start gap-3.5">
                    <span className="font-mono-tabular mt-0.5 text-xs font-bold text-[#6B183F] dark:text-[#D0A64B]">
                      0{idx + 1}
                    </span>
                    <span className="text-sm leading-relaxed text-[var(--card-foreground)]">
                      {misi}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="wacana-surface-3d rounded-2xl border border-[#D0A64B]/30 p-6 sm:p-8 text-[#FFFFFF] lg:col-span-5 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D0A64B]">
                Kartu Identitas Resmi
              </p>

              <dl className="mt-6 divide-y divide-[#D0A64B]/20 text-sm">
                {[
                  ['Organisasi', settings.orgName],
                  ['Wilayah', settings.region],
                  ['Naungan', settings.naungan],
                  ['Platform', `${settings.siteName} — Digital Headquarters`],
                  ['Slogan', settings.slogan],
                  ['Didirikan', settings.established],
                ].map(([dt, dd]) => (
                  <div key={dt} className="flex items-start justify-between gap-3 py-2.5 sm:gap-4 sm:py-3.5">
                    <dt className="text-[11px] sm:text-xs font-medium uppercase tracking-[0.12em] text-[#FFFFFF]/65 shrink-0">
                      {dt}
                    </dt>
                    <dd className="text-right text-xs sm:text-sm font-medium text-[#FFFFFF]">{dd}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <p className="mt-6 border-t border-[#D0A64B]/20 pt-5 font-editorial text-base italic text-[#D0A64B]">
              “{settings.acronym}.”
            </p>
          </div>
        </div>

        {/* Biografi Pimpinan */}
        {ketuaList.length > 0 && (
          <div className="mt-12">
            <div className="flex items-center justify-between border-b border-[var(--hairline)] pb-4">
              <h3 className="font-editorial text-xl font-bold text-[var(--foreground)]">
                Biografi Pimpinan
              </h3>
              <span className="text-xs font-medium text-[var(--muted-foreground)]">
                Ketua PAC IPNU & IPPNU
              </span>
            </div>

            <div className="mt-6 grid gap-6 md:grid-cols-2">
              {ketuaList.map((leader) => (
                <article
                  key={leader.id}
                  className="wacana-card-3d group flex flex-col gap-4 rounded-2xl border p-6 sm:flex-row"
                >
                  <div className="wacana-icon-glossy font-editorial flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border text-lg font-bold text-[#D0A64B]">
                    {leader.initials}
                  </div>
                  <div>
                    <p className="font-mono-tabular text-xs font-medium text-[#6B183F] dark:text-[#D0A64B]">
                      {leader.affiliation} · {leader.period}
                    </p>
                    <h4 className="font-editorial mt-1 text-lg font-bold text-[var(--card-foreground)]">
                      {leader.name}
                    </h4>
                    <p className="text-xs font-semibold text-[var(--muted-foreground)]">
                      {leader.role}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-[var(--muted-foreground)]">
                      {leader.bio}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function KnowledgeCenter({
  repositories,
  onSelectRepository,
}: {
  repositories: KnowledgeRepository[];
  onSelectRepository: (repo: KnowledgeRepository) => void;
}) {
  const totalCount = repositories.reduce((sum, r) => sum + r.totalEntries, 0);

  return (
    <section
      id="pengetahuan"
      className="scroll-mt-28 sm:scroll-mt-36 mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:py-20"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6B183F] dark:text-[#D0A64B]">
            Knowledge · Pusat Pengetahuan
          </p>
          <h2 className="font-editorial mt-3 text-2xl font-bold text-[var(--foreground)] sm:text-4xl text-balance">
            Khazanah pemikiran yang terdokumentasi dan dapat diwariskan.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[var(--muted-foreground)]">
            Repositori terkurasi yang menyatukan sejarah, tradisi, panduan kaderisasi, manajemen
            organisasi, dan arsip publikasi PAC IPNU-IPPNU Patrol.
          </p>
        </div>
        <span className="font-mono-tabular text-xs font-semibold text-[#6B183F] dark:text-[#D0A64B]">
          {totalCount} entri terkurasi
        </span>
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {repositories.map((repo) => (
          <article
            key={repo.id}
            className="wacana-card-3d group flex flex-col justify-between rounded-2xl border"
          >
            <button
              type="button"
              onClick={() => onSelectRepository(repo)}
              className="flex flex-1 flex-col justify-between p-6 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D0A64B]"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-xs font-semibold text-[#6B183F] dark:text-[#D0A64B]">
                    {repo.number}
                  </span>
                  <span className="wacana-icon-glossy flex h-7 w-7 items-center justify-center rounded-md border text-[#D0A64B]">
                    <BookMarked className="h-3.5 w-3.5 wacana-icon-shine" />
                  </span>
                </div>
                <h3 className="font-editorial mt-3 text-lg font-bold text-[var(--card-foreground)]">
                  {repo.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted-foreground)]">
                  {repo.description}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[var(--hairline)] pt-3.5 text-xs">
                <span className="font-mono-tabular font-semibold text-[var(--card-foreground)]">
                  {repo.totalEntries} entri
                </span>
                <span className="text-[var(--muted-foreground)]">{repo.updatedLabel}</span>
              </div>
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}

export function EcosystemSection({
  settings,
  onExploreWacana,
}: {
  settings: SiteSettings;
  onExploreWacana: () => void;
}) {
  return (
    <section
      id="ekosistem"
      className="scroll-mt-28 sm:scroll-mt-36 border-y border-[var(--hairline)] bg-[var(--surface)]/55 py-10 sm:py-14 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6B183F] dark:text-[#D0A64B]">
            Ecosystem · Hybrid Integrated Architecture
          </p>
          <h2 className="font-editorial mt-3 text-2xl font-bold text-[var(--foreground)] sm:text-4xl text-balance">
            Satu organisasi. Tiga layanan. Kapabilitas bersama, tanggung jawab terpisah.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[var(--muted-foreground)]">
            WACANA, SIPATRA, dan Portal Pendaftaran berdiri sebagai satu ekosistem digital organisasi
            — terintegrasi pada hal yang berbagi fungsi, terpisah pada domain yang membutuhkan
            isolasi.
          </p>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {[
            {
              title: 'One Organization',
              desc: 'Tiga layanan dalam satu ekosistem organisasi yang utuh.',
            },
            {
              title: 'Shared Capabilities',
              desc: 'Identitas, autentikasi, struktur, dan kalender dikelola terpusat.',
            },
            {
              title: 'Separate Domains',
              desc: 'Data publik, administrasi, dan pendaftaran tetap terpisah.',
            },
          ].map((pillar) => (
            <div
              key={pillar.title}
              className="wacana-card-3d rounded-2xl border p-5"
            >
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#6B183F] dark:text-[#D0A64B]">
                <Layers className="h-4 w-4 wacana-icon-shine" />
                <span>{pillar.title}</span>
              </div>
              <p className="mt-2 text-sm text-[var(--muted-foreground)]">{pillar.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          {/* WACANA */}
          <article className="wacana-card-3d flex flex-col justify-between rounded-2xl border p-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6B183F] dark:text-[#D0A64B]">
                Public Digital Headquarters
              </p>
              <h3 className="font-editorial mt-2 text-2xl font-bold text-[var(--card-foreground)]">
                WACANA
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[var(--muted-foreground)]">
                Portal publik resmi organisasi. Pusat informasi, publikasi, pemikiran, aspirasi, dan
                dokumentasi yang ditujukan untuk masyarakat luas.
              </p>
              <ul className="mt-5 space-y-2 border-t border-[var(--hairline)] pt-4 text-sm text-[var(--card-foreground)]">
                <li>· Berita & Publikasi</li>
                <li>· Opini & Pemikiran</li>
                <li>· Pendidikan & Kaderisasi</li>
                <li>· Agenda Publik</li>
                <li>· Dokumentasi & Arsip</li>
              </ul>
            </div>

            <button
              type="button"
              onClick={onExploreWacana}
              className="wacana-icon-glossy mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-[#FFFFFF] hover:text-[#D0A64B]"
            >
              <span>Jelajahi WACANA</span>
              <ArrowRight className="h-4 w-4 wacana-icon-shine" />
            </button>
          </article>

          {/* SIPATRA */}
          <article className="wacana-card-3d flex flex-col justify-between rounded-2xl border p-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6B183F] dark:text-[#D0A64B]">
                Administrative Management System
              </p>
              <h3 className="font-editorial mt-2 text-2xl font-bold text-[var(--card-foreground)]">
                SIPATRA
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[var(--muted-foreground)]">
                Sistem administrasi internal organisasi. Persuratan, pengelolaan kas, struktur
                pengurus, dokumen internal, dan tata kelola organisasi.
              </p>
              <ul className="mt-5 space-y-2 border-t border-[var(--hairline)] pt-4 text-sm text-[var(--card-foreground)]">
                <li>· Persuratan & Persetujuan</li>
                <li>· Administrasi Keuangan</li>
                <li>· Struktur Pengurus</li>
                <li>· Dokumen Internal</li>
                <li>· Arsip Administrasi</li>
              </ul>
            </div>

            <a
              href={sanitizeSafeUrl(settings.portalSopatraUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-[var(--foreground)] transition-colors hover:border-[#D0A64B] hover:text-[#6B183F] dark:hover:text-[#D0A64B]"
            >
              <span>Buka SIPATRA</span>
              <ArrowUpRight className="h-4 w-4 wacana-icon-shine" />
            </a>
          </article>

          {/* Portal Pendaftaran */}
          <article className="wacana-card-3d flex flex-col justify-between rounded-2xl border p-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6B183F] dark:text-[#D0A64B]">
                Registration Management System
              </p>
              <h3 className="font-editorial mt-2 text-2xl font-bold text-[var(--card-foreground)]">
                Portal Pendaftaran
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[var(--muted-foreground)]">
                Layanan pendaftaran kegiatan, informasi MAKESTA, lomba, pemeriksaan status, dan
                layanan panitia. Tetap menjadi layanan tersendiri.
              </p>
              <ul className="mt-5 space-y-2 border-t border-[var(--hairline)] pt-4 text-sm text-[var(--card-foreground)]">
                <li>· Pendaftaran Kegiatan</li>
                <li>· Informasi MAKESTA</li>
                <li>· Informasi Lomba</li>
                <li>· Pemeriksaan Status</li>
                <li>· Layanan Panitia</li>
              </ul>
            </div>

            <a
              href={sanitizeSafeUrl(settings.portalPendaftaranUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-[var(--foreground)] transition-colors hover:border-[#D0A64B] hover:text-[#6B183F] dark:hover:text-[#D0A64B]"
            >
              <span>Buka Portal Pendaftaran</span>
              <ArrowUpRight className="h-4 w-4 wacana-icon-shine" />
            </a>
          </article>
        </div>

        <div className="wacana-surface-3d mt-8 flex items-start gap-4 rounded-2xl border border-[#D0A64B]/30 p-6 text-[#FFFFFF]">
          <span className="wacana-icon-glossy flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border text-[#D0A64B]">
            <ShieldCheck className="h-5 w-5 wacana-icon-shine" />
          </span>
          <div>
            <p className="font-editorial text-base font-bold text-[#D0A64B]">
              Integrasi yang aman, auditable, dan tidak menyatukan apa yang harus tetap terpisah.
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#FFFFFF]/80">
              Setiap integrasi melewati autentikasi layanan, otorisasi, validasi data, pembatasan
              request, audit log, dan kebijakan keamanan terisolasi sesuai klasifikasinya.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function LeadershipPreview({
  leaders,
  onOpenFullStructure,
}: {
  leaders: Leader[];
  onOpenFullStructure: () => void;
}) {
  const previewLeaders = leaders.slice(0, 4);

  return (
    <section
      id="struktur"
      className="scroll-mt-28 sm:scroll-mt-36 mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:py-20"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6B183F] dark:text-[#D0A64B]">
            Leadership · Struktur Pengurus
          </p>
          <h2 className="font-editorial mt-3 text-2xl font-bold text-[var(--foreground)] sm:text-4xl text-balance">
            Kepemimpinan yang menjaga kesinambungan pergerakan.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[var(--muted-foreground)]">
            Tinjauan struktur kepemimpinan PAC IPNU-IPPNU Kecamatan Patrol. Ketua Umum sebagai
            Primary Organization Owner, didampingi pimpinan IPNU dan IPPNU.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenFullStructure}
          className="wacana-card-3d inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold text-[var(--foreground)] hover:border-[#D0A64B] hover:text-[#6B183F] dark:hover:text-[#D0A64B] whitespace-nowrap shrink-0 self-start md:self-auto"
        >
          <Users className="h-4 w-4 text-[#6B183F] dark:text-[#D0A64B] wacana-icon-shine" />
          <span>Struktur Lengkap</span>
        </button>
      </div>

      <div className="wacana-surface-3d mt-8 rounded-2xl border border-[#D0A64B]/35 p-6 sm:p-8 text-[#FFFFFF]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D0A64B]">
              Primary Organization Owner
            </p>
            <h3 className="font-editorial mt-2 text-xl font-bold sm:text-2xl">
              Ketua Umum PAC IPNU-IPPNU Kecamatan Patrol
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#FFFFFF]/80">
              Pemegang otoritas organisasi tertinggi dalam pengawasan ekosistem digital
              WACANA–SIPATRA, sesuai kewenangan organisasi dan keputusan yang sah.
            </p>
          </div>
          <div className="text-xs font-medium uppercase tracking-[0.14em] text-[#D0A64B] whitespace-nowrap">
            Pengawasan · Lintas Layanan
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-3.5 sm:gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {previewLeaders.map((leader) => (
          <article
            key={leader.id}
            className="wacana-card-3d group flex flex-row items-center justify-between gap-3.5 rounded-2xl border p-4 sm:flex-col sm:items-start sm:p-6"
          >
            <div className="flex items-center gap-3.5 sm:block min-w-0">
              <div className="wacana-icon-glossy font-editorial flex h-12 w-12 shrink-0 items-center justify-center rounded-full border text-base font-bold text-[#D0A64B]">
                {leader.initials}
              </div>
              <div className="min-w-0">
                <h3 className="font-editorial sm:mt-4 text-base sm:text-lg font-bold text-[var(--card-foreground)] truncate sm:whitespace-normal">
                  {leader.name}
                </h3>
                <p className="mt-0.5 sm:mt-1 text-xs font-medium text-[var(--muted-foreground)]">
                  {leader.role}
                </p>
              </div>
            </div>
            <p className="shrink-0 sm:mt-4 sm:w-full sm:border-t sm:border-[var(--hairline)] sm:pt-3 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-[#6B183F] dark:text-[#D0A64B]">
              {leader.affiliation}
            </p>
          </article>
        ))}
      </div>

      <p className="mt-6 text-xs text-[var(--muted-foreground)]">
        Empat jabatan utama — Ketua & Sekretaris PAC IPNU dan PAC IPPNU — memiliki kewenangan
        berdasarkan jabatan dan batas organisasinya masing-masing.
      </p>
    </section>
  );
}
