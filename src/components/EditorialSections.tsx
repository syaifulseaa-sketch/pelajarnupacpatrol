import { useState } from 'react';
import { ArrowRight, CheckCircle2, Eye } from 'lucide-react';
import {
  formatIndonesianDate,
  formatReadCount,
  type ImageOrientation,
} from '../lib/wacana-utils.ts';
import type { BidangPillar, EditorialBlock, Publication } from '../types/wacana.ts';
import { ArticlePhoto } from './ArticlePhoto.tsx';

function blockVal(blocks: Record<string, EditorialBlock>, key: string, fallback: string): string {
  return blocks[key]?.value || fallback;
}

export function WacanaPrinciple({ blocks }: { blocks: Record<string, EditorialBlock> }) {
  const letters = [
    {
      num: '01',
      char: 'W',
      word: blockVal(blocks, 'letter.W.word', 'Wadah'),
      meaning: blockVal(
        blocks,
        'letter.W.meaning',
        'Ruang resmi bagi seluruh aspirasi pelajar untuk didengar dan ditindaklanjuti.'
      ),
    },
    {
      num: '02',
      char: 'A',
      word: blockVal(blocks, 'letter.A1.word', 'Aspirasi'),
      meaning: blockVal(
        blocks,
        'letter.A1.meaning',
        'Suara organisasi yang dijaga, dimurnikan, dan disalurkan dengan tertib.'
      ),
    },
    {
      num: '03',
      char: 'C',
      word: blockVal(blocks, 'letter.C.word', 'Catatan'),
      meaning: blockVal(
        blocks,
        'letter.C.meaning',
        'Dokumentasi yang akurat, terkurasi, dan dapat ditelusuri kembali.'
      ),
    },
    {
      num: '04',
      char: 'A',
      word: blockVal(blocks, 'letter.A2.word', 'Aktualisasi'),
      meaning: blockVal(
        blocks,
        'letter.A2.meaning',
        'Perwujudan nilai organisasi dalam aksi nyata yang terukur.'
      ),
    },
    {
      num: '05',
      char: 'N',
      word: blockVal(blocks, 'letter.N.word', 'Nalar'),
      meaning: blockVal(
        blocks,
        'letter.N.meaning',
        'Kedalaman berpikir sebagai fondasi setiap gagasan dan keputusan.'
      ),
    },
    {
      num: '06',
      char: 'A',
      word: blockVal(blocks, 'letter.A3.word', 'Aksi'),
      meaning: blockVal(
        blocks,
        'letter.A3.meaning',
        'Pergerakan nyata yang membawa manfaat bagi pelajar dan masyarakat.'
      ),
    },
  ];

  return (
    <section className="border-y border-[var(--hairline)] bg-[var(--surface)]/55 py-9 sm:py-14 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6B183F] dark:text-[#D0A64B]">
            {blockVal(blocks, 'principle.kicker', 'Etymology · Makna Nama')}
          </p>
          <h2 className="font-editorial mt-3 text-2xl font-bold leading-tight text-[var(--foreground)] sm:text-4xl text-balance">
            {blockVal(blocks, 'principle.title', 'WACANA — bukan sekadar nama, melainkan amanat.')}
          </h2>
          <p className="mt-3 sm:mt-4 text-sm sm:text-base leading-relaxed text-[var(--muted-foreground)]">
            {blockVal(
              blocks,
              'principle.intro',
              'Setiap huruf menjadi prinsip kerja organisasi. Wadah, Aspirasi, Catatan, Aktualisasi, Nalar, dan Aksi — enam pilar yang menentukan arah pergerakan PAC IPNU-IPPNU Kecamatan Patrol.'
            )}
          </p>
        </div>

        <div className="mt-7 sm:mt-10 grid gap-3.5 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {letters.map((item) => (
            <article
              key={item.num}
              className="wacana-card-3d group flex flex-col justify-between rounded-2xl border p-4 sm:p-6"
            >
              <div className="flex items-start gap-4">
                <span className="wacana-icon-glossy font-editorial flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border text-2xl font-bold text-[#D0A64B]">
                  {item.char}
                </span>
                <div>
                  <h3 className="font-editorial text-xl font-bold text-[var(--card-foreground)]">
                    {item.word}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--muted-foreground)]">
                    {item.meaning}
                  </p>
                </div>
              </div>
              <div className="mt-5 flex justify-end border-t border-[var(--hairline)] pt-3">
                <span className="font-mono-tabular text-xs font-semibold text-[#6B183F] dark:text-[#D0A64B]">
                  {item.num}
                </span>
              </div>
            </article>
          ))}
        </div>

        <div className="wacana-surface-3d mt-8 flex flex-col gap-6 rounded-2xl border border-[#D0A64B]/30 p-6 text-[#FFFFFF] lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D0A64B]">
              Positioning
            </p>
            <p className="font-editorial mt-1 text-lg font-semibold">
              The Digital Headquarters of PAC IPNU-IPPNU Patrol.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            {[
              { title: 'Nasional', sub: 'Standar Referensi' },
              { title: 'Editorial', sub: 'Jurnalisme Premium' },
              { title: 'Hybrid', sub: 'Ekosistem Terpadu' },
              { title: 'Zero Trust', sub: 'Keamanan Fondasi' },
            ].map((pos) => (
              <div key={pos.title}>
                <p className="font-editorial text-sm font-bold text-[#D0A64B]">{pos.title}</p>
                <p className="mt-0.5 text-xs text-[#FFFFFF]/75">{pos.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function OpiniSpotlight({
  opini,
  onReadOpini,
}: {
  opini: Publication | undefined;
  onReadOpini: (pub: Publication) => void;
}) {
  const [orientation, setOrientation] = useState<ImageOrientation>('landscape');

  if (!opini) return null;

  const orientationLabel =
    orientation === 'portrait'
      ? 'Format Potret Editorial'
      : orientation === 'square'
        ? 'Format Persegi Editorial'
        : 'Format Lanskap Editorial';

  return (
    <section
      id="opini"
      className="scroll-mt-28 sm:scroll-mt-36 mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:py-20"
    >
      <div className="grid items-stretch gap-6 sm:gap-8 lg:grid-cols-12">
        <div className="wacana-surface-3d flex flex-col overflow-hidden rounded-2xl border border-[#D0A64B]/30 lg:col-span-5">
          <div className="relative overflow-hidden">
            <ArticlePhoto
              src={opini.image}
              alt={opini.title}
              mode="spotlight"
              fallbackLabel={opini.category}
              onOrientationDetected={(o) => setOrientation(o)}
            />
          </div>
          <div className="flex flex-1 flex-col justify-between p-5 text-[#FFFFFF]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D0A64B]">
                Kolom Opini
              </p>
              <p className="mt-1 text-sm font-medium">
                {opini.authorName} · {opini.authorRole}
              </p>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#D0A64B]/20 pt-3 text-xs text-[#FFFFFF]/75">
              <span>Terbit {formatIndonesianDate(opini.publishedAt)} · {orientationLabel}</span>
              <span className="inline-flex items-center gap-1 font-mono-tabular text-[#D0A64B]">
                <Eye className="h-3.5 w-3.5 wacana-icon-shine" />
                <span>{formatReadCount(opini.readCount, 'views')}</span>
              </span>
            </div>
          </div>
        </div>

        <div className="wacana-card-3d flex flex-col justify-between rounded-2xl border p-6 sm:p-10 lg:col-span-7">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6B183F] dark:text-[#D0A64B]">
              Opini · Ruang Pemikiran
            </p>
            <h2 className="font-editorial mt-3 text-2xl font-bold leading-tight text-[var(--card-foreground)] sm:text-4xl text-balance">
              Pemikiran yang dibaca, dipertimbangkan, dan dijawab.
            </h2>

            <div className="mt-6 border-y border-[var(--hairline)] py-6">
              <p className="wacana-article-title-hd text-xl font-semibold italic leading-[1.35] tracking-[-0.012em] text-[var(--card-foreground)]">
                “{opini.title}”
              </p>
              <p className="wacana-card-excerpt-hd mt-3 text-sm sm:text-[15px] text-[var(--muted-foreground)]">
                {opini.excerpt}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="wacana-icon-glossy font-editorial flex h-11 w-11 items-center justify-center rounded-full border text-sm font-bold text-[#D0A64B]">
                {opini.authorName
                  .split(' ')
                  .slice(0, 2)
                  .map((w) => w[0])
                  .join('')}
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--card-foreground)]">
                  {opini.authorName}
                </p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  {opini.authorRole} · {formatIndonesianDate(opini.publishedAt)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onReadOpini(opini)}
              className="wacana-icon-glossy inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg border px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-[#FFFFFF] hover:text-[#D0A64B] whitespace-nowrap shrink-0"
            >
              <span>Baca Opini</span>
              <ArrowRight className="h-4 w-4 wacana-icon-shine" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export const BIDANG_PILLARS: BidangPillar[] = [
  {
    num: '01',
    id: 'kaderisasi',
    title: 'Kaderisasi',
    coordinator: 'Muhammad Rizki Aulia · Dept. Kaderisasi',
    desc: 'Pembentukan kader pelajar yang berakar pada tradisi keilmuan dan akhlak Nahdlatul Ulama, dari tingkat dasar hingga lanjutan.',
    activities: [
      {
        title: 'MAKESTA (Masa Kesetiaan Anggota)',
        detail: 'Gerbang resmi pengenalan Aswaja, ke-IPNU-IPPNU-an, dan keorganisasian tingkat kecamatan.',
      },
      {
        title: 'Muharrik & Pendampingan RTL 90 Hari',
        detail: 'Pembinaan lanjutan alumni MAKESTA pada pimpinan ranting desa dan komisariat sekolah.',
      },
      {
        title: 'Latihan Kepemimpinan Pelajar (LKP)',
        detail: 'Pelatihan tata kelola rapat, manajemen kepanitiaan, dan perumusan program kerja.',
      },
    ],
    programs: ['MAKESTA', 'Muharrik RTL', 'Latihan Kepemimpinan'],
    outcomes: 'Kurikulum 6 materi pokok · Pembinaan ranting & komisariat',
    ctaLabel: 'Lihat Publikasi Kaderisasi',
    actionTarget: { type: 'category', category: 'Kaderisasi' },
    keywords: ['kaderisasi', 'makesta', 'kepemimpinan', 'muharrik', 'rtl'],
  },
  {
    num: '02',
    id: 'pendidikan-literasi',
    title: 'Pendidikan',
    coordinator: 'Siti Nur Ainiyah · Dept. Pendidikan & Literasi',
    desc: 'Penguatan literasi, diskusi keilmuan, dan ruang belajar terstruktur sebagai fondasi nalar kritis pelajar di Kecamatan Patrol.',
    activities: [
      {
        title: 'Taman Baca Pelajar PAC Patrol',
        detail: 'Kurasi buku pemikiran keislaman Nusantara, sejarah pergerakan, dan keterampilan menulis.',
      },
      {
        title: 'Bedah Buku Bulanan',
        detail: 'Forum ulasan buku terbuka dengan luaran resensi tertulis maupun rencana aksi siswa.',
      },
      {
        title: 'Kelas Esai & Jurnalisme Pelajar',
        detail: 'Latihan rutin membaca kritis, penulisan kolom opini, dan penyuntingan naskah kader.',
      },
    ],
    programs: ['Bedah Buku', 'Taman Baca', 'Kelas Esai'],
    outcomes: 'Agenda literasi bulanan · Lingkar diskusi pelajar akhir pekan',
    ctaLabel: 'Lihat Publikasi Pendidikan',
    actionTarget: { type: 'category', category: 'Pendidikan' },
    keywords: ['pendidikan', 'literasi', 'bedah buku', 'taman baca', 'membaca'],
  },
  {
    num: '03',
    id: 'publikasi-editorial',
    title: 'Publikasi',
    coordinator: 'Nadia Rahmawati · Redaksi WACANA',
    desc: 'Mesin publikasi profesional yang merawat gagasan, memverifikasi fakta, dan mengabarkan pergerakan dengan standar editorial terjaga.',
    activities: [
      {
        title: 'Liputan Berita & Pergerakan',
        detail: 'Pelaporan kegiatan cabang, ranting desa, dan komisariat sekolah secara akurat.',
      },
      {
        title: 'Kolom Opini & Gagasan Pelajar',
        detail: 'Wadah pemikiran kritis kader membaca isu pendidikan, budaya literasi, dan sosial.',
      },
      {
        title: 'Arsip Visual Potret & Lanskap',
        detail: 'Dokumentasi fotografi potret dan lanskap terkurasi lengkap dengan catatan waktu, tempat, dan narasi.',
      },
    ],
    programs: ['Berita', 'Opini', 'Arsip Visual'],
    outcomes: 'Standar verifikasi redaksi · Katalog berita, opini & dokumentasi',
    ctaLabel: 'Jelajahi Semua Publikasi',
    actionTarget: { type: 'category', category: 'Semua' },
    keywords: ['publikasi', 'berita', 'opini', 'arsip', 'redaksi'],
  },
  {
    num: '04',
    id: 'pusat-pengetahuan-bidang',
    title: 'Pusat Pengetahuan',
    coordinator: 'Nadia Rahmawati · Tim Kurasi Dokumen',
    desc: 'Penyusunan dan dokumentasi khazanah pemikiran organisasi agar mudah ditelusuri, dipelajari, dan diwariskan kepada generasi pengurus.',
    activities: [
      {
        title: 'Repositori Sejarah & Tradisi NU',
        detail: '42 entri kajian fikrah Nahdliyah dan jejak historis IPNU (1954) serta IPPNU (1955).',
      },
      {
        title: 'Panduan Kaderisasi Terstruktur',
        detail: '28 entri modul kurikulum MAKESTA hingga panduan pendampingan kader baru.',
      },
      {
        title: 'Manajemen Organisasi & Arsip',
        detail: '176 entri pedoman persuratan SIPATRA, tata kelola rapat, dan gaya editorial WACANA.',
      },
    ],
    programs: ['Repositori', 'Panduan', 'Dokumentasi'],
    outcomes: '246+ entri terkurasi · Terbuka untuk pelajar & pengurus',
    ctaLabel: 'Buka Pusat Pengetahuan',
    actionTarget: { type: 'section', sectionId: '#pengetahuan' },
    keywords: ['pengetahuan', 'repositori', 'panduan', 'sejarah', 'sipatra'],
  },
  {
    num: '05',
    id: 'aksi-nyata',
    title: 'Aksi Nyata',
    coordinator: 'Tim Sosial & Pengabdian PAC Patrol',
    desc: 'Perwujudan nilai organisasi dalam gerakan sosial yang membawa manfaat langsung bagi pelajar, madrasah, dan warga Kecamatan Patrol.',
    activities: [
      {
        title: 'Bakti Sosial & Jumat Berbagi',
        detail: 'Penyaluran perlengkapan sekolah dan santunan pelajar bersama ranting desa.',
      },
      {
        title: 'Aksi Bersih & Penghijauan Pesisir',
        detail: 'Kerja bakti relawan pelajar menjaga lingkungan pesisir Pantura, mushala, dan sekolah.',
      },
      {
        title: 'Posko Kepedulian & Advokasi Siswa',
        detail: 'Pendampingan akses informasi pendidikan menengah serta respon cepat kebencanaan.',
      },
    ],
    programs: ['Bakti Sosial', 'Bersih Pesisir', 'Advokasi Siswa'],
    outcomes: 'Relawan pelajar lintas desa · Terdokumentasi di WACANA',
    ctaLabel: 'Lihat Agenda Aksi Nyata',
    actionTarget: { type: 'section', sectionId: '#agenda' },
    keywords: ['aksi nyata', 'bakti sosial', 'pesisir', 'advokasi', 'peduli'],
  },
  {
    num: '06',
    id: 'bidang-aspirasi',
    title: 'Aspirasi',
    coordinator: 'Hendra Wijaya Kusuma · Kesekretariatan',
    desc: 'Ruang resmi bagi suara pelajar, pengurus ranting, dan masyarakat untuk didengar, dimurnikan, dan ditindaklanjuti secara tertib.',
    activities: [
      {
        title: 'Formulir Aspirasi Terklasifikasi',
        detail: 'Penerimaan usulan kategori literasi, kaderisasi, komunikasi, sosial, hingga tata kelola.',
      },
      {
        title: 'Kode Lacak Transparan (WAC)',
        detail: 'Setiap aspirasi memperoleh nomor lacak unik untuk memantau status penindaklanjutan.',
      },
      {
        title: 'Disposisi & Respons Pengurus',
        detail: 'Setiap masukan diarahkan ke bidang terkait dengan catatan resmi progres penyelesaian.',
      },
    ],
    programs: ['Layanan Aspirasi', 'Kode Lacak WAC', 'Dialog Pelajar'],
    outcomes: 'Pelacakan status terbuka · Klasifikasi Diterima hingga Selesai',
    ctaLabel: 'Kirim atau Lacak Aspirasi',
    actionTarget: { type: 'section', sectionId: '#aspirasi' },
    keywords: ['aspirasi', 'lacak', 'dialog', 'suara', 'usulan'],
  },
  {
    num: '07',
    id: 'komunikasi',
    title: 'Bidang Komunikasi',
    coordinator: 'Ahmad Fadhilah · Koordinator Bidang Komunikasi',
    desc: 'Pengelolaan komunikasi publik, kehumasan satu pintu, protokol siaran pers, media sosial resmi, dan sinergi jejaring informasi antar-ranting serta komisariat se-Kecamatan Patrol.',
    activities: [
      {
        title: 'Kehumasan Satu Pintu & Siaran Pers',
        detail: 'Penyusunan rilis pers resmi dengan narasumber terverifikasi serta bahasa yang jernih.',
      },
      {
        title: 'Sinergi Media Ranting & Komisariat',
        detail: 'Protokol pelaporan 24 jam (5W+1H & foto dokumentasi) dari desa dan sekolah menuju WACANA.',
      },
      {
        title: 'Penyelarasan Media Sosial Resmi',
        detail: 'Sinkronisasi kampanye visual Instagram & YouTube dengan pendalaman artikel portal.',
      },
    ],
    programs: ['Humas & Siaran Pers', 'Media Sosial', 'Jejaring Ranting'],
    outcomes: 'Kanal ranting terhubung · Protokol rilis pers terpadu',
    ctaLabel: 'Lihat Publikasi Komunikasi',
    actionTarget: { type: 'category', category: 'Komunikasi' },
    keywords: ['komunikasi', 'humas', 'siaran pers', 'ranting', 'media'],
    featuredWide: true,
  },
];

export function PendidikanPillars({
  onSelectBidang,
  onTriggerBidangAction,
}: {
  onSelectBidang?: (bidang: BidangPillar) => void;
  onTriggerBidangAction?: (bidang: BidangPillar) => void;
}) {
  return (
    <section
      id="pendidikan"
      className="scroll-mt-28 sm:scroll-mt-36 border-y border-[var(--hairline)] bg-[var(--surface)]/55 py-9 sm:py-14 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6B183F] dark:text-[#D0A64B]">
            Pillars · Bidang Garapan
          </p>
          <h2 className="font-editorial mt-3 text-2xl font-bold text-[var(--foreground)] sm:text-4xl text-balance">
            Tujuh bidang garapan yang menyatukan pemikiran dan aksi.
          </h2>
          <p className="mt-3 sm:mt-4 text-sm sm:text-base leading-relaxed text-[var(--muted-foreground)]">
            Pendidikan, kaderisasi, publikasi, pengetahuan, aksi nyata, aspirasi, dan komunikasi —
            seluruh bidang terisi dengan program aktif yang saling menguatkan.
          </p>
        </div>

        <div className="mt-7 sm:mt-10 grid gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {BIDANG_PILLARS.map((item) => (
            <article
              key={item.num}
              id={item.featuredWide ? 'komunikasi' : item.id}
              className={`wacana-card-3d scroll-mt-28 sm:scroll-mt-36 flex flex-col justify-between rounded-2xl border p-4 sm:p-6 ${
                item.featuredWide ? 'sm:col-span-2 lg:col-span-3' : ''
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono-tabular text-xs font-bold tracking-[0.16em] text-[#6B183F] dark:text-[#D0A64B]">
                    {item.num} · BIDANG
                  </span>
                  <span className="text-[11px] font-medium text-[var(--muted-foreground)]">
                    {item.coordinator}
                  </span>
                </div>

                <h3 className="font-editorial mt-2 text-xl font-bold text-[var(--card-foreground)]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--muted-foreground)]">
                  {item.desc}
                </p>

                <div
                  className={`mt-4 rounded-lg border border-[var(--hairline)] bg-[var(--surface)]/75 p-3.5 ${
                    item.featuredWide ? 'grid gap-3 md:grid-cols-3' : 'space-y-2.5'
                  }`}
                >
                  {item.activities.map((act) => (
                    <div key={act.title} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6B183F] dark:text-[#D0A64B] wacana-icon-shine" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--card-foreground)]">
                          {act.title}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--muted-foreground)]">
                          {act.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-3 border-t border-[var(--hairline)] pt-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <p className="text-xs font-medium text-[var(--muted-foreground)]">
                  {item.outcomes}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {onSelectBidang && (
                    <button
                      type="button"
                      onClick={() => onSelectBidang(item)}
                      className="wacana-nav-3d inline-flex items-center gap-1.5 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-3 py-2 sm:py-1.5 text-xs font-semibold text-[var(--foreground)] hover:border-[#D0A64B] hover:text-[#6B183F] dark:hover:text-[#D0A64B] whitespace-nowrap shrink-0"
                    >
                      <span>Detail</span>
                    </button>
                  )}
                  {onTriggerBidangAction && (
                    <button
                      type="button"
                      onClick={() => onTriggerBidangAction(item)}
                      className="wacana-icon-glossy inline-flex flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-lg border px-3.5 py-2 sm:py-1.5 text-xs font-bold text-[#FFFFFF] hover:text-[#D0A64B] whitespace-nowrap shrink-0"
                    >
                      <span>{item.ctaLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5 wacana-icon-shine" />
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
