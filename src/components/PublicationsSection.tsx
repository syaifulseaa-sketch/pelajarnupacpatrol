import { CalendarDays, Camera, Eye } from 'lucide-react';
import {
  estimateReadingMinutes,
  formatIndonesianDate,
  formatReadCount,
} from '../lib/wacana-utils.ts';
import type { Publication, PublicationCategory } from '../types/wacana.ts';
import { ArticlePhoto } from './ArticlePhoto.tsx';

interface PublicationsSectionProps {
  publications: Publication[];
  selectedCategory: 'Semua' | PublicationCategory;
  onSelectCategory: (cat: 'Semua' | PublicationCategory) => void;
  onOpenArticle: (pub: Publication) => void;
}

const CATEGORIES: Array<'Semua' | PublicationCategory> = [
  'Semua',
  'Berita',
  'Opini',
  'Pendidikan',
  'Kaderisasi',
  'Komunikasi',
  'Dokumentasi',
];

export function PublicationsSection({
  publications,
  selectedCategory,
  onSelectCategory,
  onOpenArticle,
}: PublicationsSectionProps) {
  const filtered =
    selectedCategory === 'Semua'
      ? publications
      : publications.filter((p) => p.category === selectedCategory);

  return (
    <section
      id="publikasi"
      className="scroll-mt-28 sm:scroll-mt-36 mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:py-16"
    >
      <div className="flex flex-col gap-4 border-b border-[var(--hairline)] pb-4 sm:pb-5 md:flex-row md:items-end md:justify-between">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6B183F] dark:text-[#D0A64B]">
              Publikasi · Mesin Jurnalisme Pelajar
            </p>
            <h2 className="font-editorial mt-1.5 text-2xl font-bold text-[var(--foreground)] sm:mt-2 sm:text-3xl text-balance">
              Berita Terbaru
            </h2>
          </div>
          <span className="font-mono-tabular text-xs font-medium text-[var(--muted-foreground)] whitespace-nowrap md:hidden">
            {filtered.length} berita
          </span>
        </div>

        <div className="flex items-center gap-3 min-w-0 -mx-4 px-4 sm:mx-0 sm:px-0">
          <div
            role="tablist"
            aria-label="Filter kategori publikasi"
            className="wacana-card-3d flex w-full md:w-auto items-center gap-1 overflow-x-auto scroll-soft rounded-xl border p-1.5"
          >
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectCategory(cat)}
                  className={`wacana-nav-3d rounded-lg px-3 py-2 sm:py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D0A64B] ${
                    active
                      ? 'wacana-icon-glossy-gold border text-[#17131A]'
                      : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
          <span className="hidden md:inline font-mono-tabular text-xs font-medium text-[var(--muted-foreground)] whitespace-nowrap">
            {filtered.length} berita
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="wacana-card-3d mt-10 rounded-2xl border p-10 text-center">
          <p className="font-editorial text-lg font-semibold text-[var(--foreground)]">
            Belum ada publikasi pada kategori {selectedCategory}.
          </p>
          <button
            type="button"
            onClick={() => onSelectCategory('Semua')}
            className="wacana-icon-glossy mt-4 rounded-lg border px-4 py-2 text-xs font-semibold text-[#FFFFFF] hover:text-[#D0A64B]"
          >
            Tampilkan Semua Publikasi
          </button>
        </div>
      ) : (
        <div className="mt-6 sm:mt-8 grid gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((pub) => {
            const photoCount = pub.gallery?.length || 1;
            const readMinutes = estimateReadingMinutes(pub.body);

            return (
              <article
                key={pub.id}
                className="wacana-card-3d group flex flex-col overflow-hidden rounded-2xl border"
              >
                <button
                  type="button"
                  onClick={() => onOpenArticle(pub)}
                  aria-label={`Baca artikel: ${pub.title}`}
                  className="flex flex-1 flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D0A64B]"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#17131A]">
                    <ArticlePhoto
                      src={pub.image}
                      alt={pub.title}
                      mode="card"
                      fallbackLabel={pub.category}
                      className="transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="absolute bottom-3 left-3 right-3 z-20 flex items-center justify-between text-[11px] font-medium text-[#FFFFFF]">
                      <span className="uppercase tracking-[0.14em] text-[#D0A64B] font-semibold">
                        {pub.category}
                      </span>
                      <span className="wacana-icon-glossy inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono-tabular text-[10px] text-[#FFFFFF]">
                        <Camera className="h-3 w-3 text-[#D0A64B] wacana-icon-shine" />
                        <span>{photoCount} foto</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--muted-foreground)] font-mono-tabular">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="h-3.5 w-3.5 text-[#6B183F] dark:text-[#D0A64B] wacana-icon-shine" />
                          <span>{formatIndonesianDate(pub.publishedAt)}</span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{readMinutes} mnt baca</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Eye className="h-3.5 w-3.5 text-[#6B183F] dark:text-[#D0A64B] wacana-icon-shine" />
                          <span>{formatReadCount(pub.readCount, 'views')}</span>
                        </span>
                      </div>

                      <h3 className="wacana-article-title-hd mt-2.5 text-lg font-bold leading-[1.34] tracking-[-0.014em] text-[var(--card-foreground)] group-hover:text-[#6B183F] dark:group-hover:text-[#D0A64B] transition-colors">
                        {pub.title}
                      </h3>

                      <p className="wacana-card-excerpt-hd mt-2.5 text-sm text-[var(--muted-foreground)] line-clamp-2">
                        {pub.excerpt}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-[var(--hairline)] pt-3.5 text-xs">
                      <span className="font-medium text-[var(--card-foreground)] truncate pr-2">
                        {pub.authorName}
                      </span>
                      <span className="shrink-0 font-semibold text-[#6B183F] dark:text-[#D0A64B] group-hover:underline underline-offset-4">
                        Baca artikel →
                      </span>
                    </div>
                  </div>
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
