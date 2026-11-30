import { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Eye } from 'lucide-react';
import {
  estimateReadingMinutes,
  formatIndonesianDate,
  formatReadCount,
} from '../lib/wacana-utils.ts';
import type { Publication } from '../types/wacana.ts';
import { ArticlePhoto } from './ArticlePhoto.tsx';

interface HeroCarouselProps {
  publications: Publication[];
  onSelectPublication: (pub: Publication) => void;
}

export function HeroCarousel({ publications, onSelectPublication }: HeroCarouselProps) {
  const slides = publications.filter((p) => p.featured).length
    ? publications.filter((p) => p.featured)
    : publications.slice(0, 5);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (slides.length <= 1 || isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [slides.length, isPaused]);

  if (!slides.length) return null;

  const current = slides[activeIndex % slides.length];

  function prevSlide() {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }

  function nextSlide() {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  }

  return (
    <section
      id="beranda"
      aria-label="Sorotan berita utama"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      className="scroll-mt-28 sm:scroll-mt-36 mx-auto max-w-7xl px-4 pt-4 pb-6 sm:px-6 sm:pt-6 sm:pb-8 lg:pt-8"
    >
      <div className="relative overflow-hidden rounded-2xl border border-[#D0A64B]/35 bg-[#17131A] shadow-[0_24px_56px_-18px_rgba(23,19,26,0.85),0_0_32px_-12px_rgba(107,24,63,0.45)]">
        <div className="relative sm:aspect-[16/8] lg:aspect-[16/7] w-full overflow-hidden">
          <div className="relative aspect-[16/9] w-full overflow-hidden sm:absolute sm:inset-0 sm:aspect-auto z-0">
            <ArticlePhoto
              src={current.image}
              alt={current.title}
              mode="hero"
              fallbackLabel={current.category}
              className="transition-opacity duration-500"
            />
          </div>

          <div className="relative z-20 flex sm:h-full items-end px-4 py-4 sm:px-16 sm:py-8 lg:px-20 lg:pb-12">
            <div className="max-w-3xl w-full">
              <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.14em] sm:tracking-[0.16em] text-[#D0A64B]">
                <span>{current.category}</span>
                <span aria-hidden="true">·</span>
                <span>{formatIndonesianDate(current.publishedAt)}</span>
                <span aria-hidden="true">·</span>
                <span>{estimateReadingMinutes(current.body)} mnt baca</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 normal-case tracking-normal font-mono-tabular">
                  <Eye className="h-3.5 w-3.5 wacana-icon-shine" />
                  <span>{formatReadCount(current.readCount, 'views')}</span>
                </span>
              </div>

              <h1 className="wacana-article-title-hd mt-2 text-[22px] font-bold leading-[1.2] text-[#FFFFFF] sm:mt-3 sm:text-3xl lg:text-5xl text-balance">
                {current.title}
              </h1>

              <p className="wacana-card-excerpt-hd mt-2 sm:mt-3 max-w-2xl text-xs sm:text-base text-[#FFFFFF]/90 line-clamp-2">
                {current.excerpt}
              </p>

              <div className="mt-4 sm:mt-5 flex flex-wrap items-center justify-between gap-3 sm:justify-start sm:gap-4">
                <button
                  type="button"
                  onClick={() => onSelectPublication(current)}
                  className="wacana-icon-glossy-gold inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 sm:px-5 text-xs font-bold uppercase tracking-[0.12em] text-[#17131A] transition-transform hover:scale-[1.01] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFFFFF] whitespace-nowrap shrink-0"
                >
                  <span>Baca Selengkapnya</span>
                  <ArrowRight className="h-4 w-4 wacana-icon-shine" />
                </button>
                <span className="text-[11px] sm:text-xs text-[#FFFFFF]/80">
                  Oleh {current.authorName}
                </span>
              </div>
            </div>
          </div>

          {slides.length > 1 && (
            <>
              <button
                type="button"
                onClick={prevSlide}
                aria-label="Slide sebelumnya"
                className="wacana-icon-glossy hidden sm:flex absolute left-5 top-1/2 z-30 -translate-y-1/2 h-10 w-10 items-center justify-center rounded-full border text-[#FFFFFF] hover:text-[#D0A64B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D0A64B]"
              >
                <ChevronLeft className="h-5 w-5 wacana-icon-shine" />
              </button>
              <button
                type="button"
                onClick={nextSlide}
                aria-label="Slide berikutnya"
                className="wacana-icon-glossy hidden sm:flex absolute right-5 top-1/2 z-30 -translate-y-1/2 h-10 w-10 items-center justify-center rounded-full border text-[#FFFFFF] hover:text-[#D0A64B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D0A64B]"
              >
                <ChevronRight className="h-5 w-5 wacana-icon-shine" />
              </button>
            </>
          )}
        </div>

        {/* Bottom slide indicator bar */}
        {slides.length > 1 && (
          <div className="flex items-center justify-between border-t border-[#D0A64B]/20 bg-[#17131A] px-4 py-2.5 sm:px-5 sm:py-3">
            <span className="font-mono-tabular text-xs text-[#FFFFFF]/75">
              Sorotan {(activeIndex % slides.length) + 1} / {slides.length}
            </span>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 mr-1 sm:hidden">
                <button
                  type="button"
                  onClick={prevSlide}
                  aria-label="Slide sebelumnya"
                  className="wacana-icon-glossy flex h-7 w-7 items-center justify-center rounded-md border text-[#FFFFFF] hover:text-[#D0A64B]"
                >
                  <ChevronLeft className="h-4 w-4 wacana-icon-shine" />
                </button>
                <button
                  type="button"
                  onClick={nextSlide}
                  aria-label="Slide berikutnya"
                  className="wacana-icon-glossy flex h-7 w-7 items-center justify-center rounded-md border text-[#FFFFFF] hover:text-[#D0A64B]"
                >
                  <ChevronRight className="h-4 w-4 wacana-icon-shine" />
                </button>
              </div>
              {slides.map((slide, index) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-label={`Slide ${index + 1}`}
                  className={`h-2 rounded-full transition-all ${
                    index === activeIndex % slides.length
                      ? 'w-6 sm:w-7 bg-[#D0A64B]'
                      : 'w-2 bg-[#FFFFFF]/30 hover:bg-[#D0A64B]/60'
                  }`}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
