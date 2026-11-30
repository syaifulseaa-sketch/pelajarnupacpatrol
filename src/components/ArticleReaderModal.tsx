import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Eye,
  History,
  MessageCircle,
  Send,
  Share2,
  Sparkles,
  Type,
  UserPen,
  X,
} from 'lucide-react';
import {
  getMilestoneStageLabel,
  resolveArticleMotivations,
} from '../lib/motivation-engine.ts';
import {
  buildArticleShareUrl,
  buildShareLinks,
  estimateReadingMinutes,
  formatIndonesianLongDate,
  formatReadCount,
  parseArticleBodyBlocks,
} from '../lib/wacana-utils.ts';
import type {
  MotivationMilestone,
  MotivationSettings,
  Publication,
  ReadingMotivationItem,
} from '../types/wacana.ts';
import { ArticlePhoto } from './ArticlePhoto.tsx';

export type ReaderTheme = 'paper' | 'light' | 'dark';
export type ReaderTextSize = 'normal' | 'large';

const READER_THEME_KEY = 'wacana_reader_theme';
const READER_SIZE_KEY = 'wacana_reader_size';
const SCROLL_MILESTONES: MotivationMilestone[] = [20, 40, 60, 80];

interface ReaderThemeTokens {
  label: string;
  swatchClass: string;
  dialogClass: string;
  headerClass: string;
  progressTrackClass: string;
  progressFillClass: string;
  surfaceClass: string;
  metaCardClass: string;
  mutedClass: string;
  accentClass: string;
  hairlineClass: string;
  dropCapClass: string;
  pullQuoteClass: string;
  monogramClass: string;
  primaryBtnClass: string;
  secondaryBtnClass: string;
  switcherBoxClass: string;
  switcherActiveClass: string;
  switcherIdleClass: string;
  closingCardClass: string;
}

const READER_THEMES: Record<ReaderTheme, ReaderThemeTokens> = {
  paper: {
    label: 'Kertas',
    swatchClass: 'bg-[#FAF7F2] border-[#B38932]',
    dialogClass: 'wacana-reader-4k-paper text-[#17131A] border-[#D0A64B]/55',
    headerClass: 'bg-[#F3ECE2]/95 border-[#541344]/14 text-[#17131A]',
    progressTrackClass: 'bg-[#541344]/10',
    progressFillClass: 'bg-gradient-to-r from-[#541344] via-[#8B315F] to-[#D0A64B]',
    surfaceClass: 'bg-[#F3ECE2]/90 border-[#541344]/16',
    metaCardClass: 'bg-[#F5EFE6]/92 border-[#541344]/16 text-[#17131A]',
    mutedClass: 'text-[#493340]',
    accentClass: 'text-[#541344]',
    hairlineClass: 'border-[#541344]/14',
    dropCapClass: 'first-letter:text-[#541344]',
    pullQuoteClass: 'border-[#541344]/24 text-[#541344]',
    monogramClass: 'border-[#D0A64B]/55 bg-[#541344] text-[#FFFFFF]',
    primaryBtnClass: 'bg-[#541344] text-[#FFFFFF] hover:bg-[#6B183F]',
    secondaryBtnClass:
      'border-[#541344]/22 bg-[#FFFFFF] text-[#17131A] hover:border-[#6B183F] hover:text-[#6B183F]',
    switcherBoxClass: 'border-[#541344]/15 bg-[#EAE0D2]',
    switcherActiveClass: 'bg-[#541344] text-[#FFFFFF] shadow-xs',
    switcherIdleClass: 'text-[#493340] hover:text-[#17131A]',
    closingCardClass:
      'border-[#D0A64B]/45 bg-gradient-to-br from-[#541344] via-[#6B183F] to-[#17131A] text-[#FFFFFF]',
  },
  light: {
    label: 'Putih',
    swatchClass: 'bg-[#FFFFFF] border-[#6B183F]',
    dialogClass: 'wacana-reader-4k-light text-[#17131A] border-[#541344]/20',
    headerClass: 'bg-[#FAF6F8]/95 border-[#541344]/12 text-[#17131A]',
    progressTrackClass: 'bg-[#541344]/10',
    progressFillClass: 'bg-gradient-to-r from-[#541344] via-[#8B315F] to-[#D0A64B]',
    surfaceClass: 'bg-[#FAF6F8]/92 border-[#541344]/15',
    metaCardClass: 'bg-[#FAF6F8]/92 border-[#541344]/16 text-[#17131A]',
    mutedClass: 'text-[#4B3041]',
    accentClass: 'text-[#541344]',
    hairlineClass: 'border-[#541344]/12',
    dropCapClass: 'first-letter:text-[#541344]',
    pullQuoteClass: 'border-[#541344]/20 text-[#541344]',
    monogramClass: 'border-[#8B315F]/40 bg-[#541344] text-[#FFFFFF]',
    primaryBtnClass: 'bg-[#541344] text-[#FFFFFF] hover:bg-[#6B183F]',
    secondaryBtnClass:
      'border-[#541344]/20 bg-[#FFFFFF] text-[#17131A] hover:border-[#6B183F] hover:text-[#541344]',
    switcherBoxClass: 'border-[#541344]/14 bg-[#F2EBEF]',
    switcherActiveClass: 'bg-[#541344] text-[#FFFFFF] shadow-xs',
    switcherIdleClass: 'text-[#4B3041] hover:text-[#17131A]',
    closingCardClass:
      'border-[#D0A64B]/45 bg-gradient-to-br from-[#541344] via-[#6B183F] to-[#17131A] text-[#FFFFFF]',
  },
  dark: {
    label: 'Malam',
    swatchClass: 'bg-[#17131A] border-[#D0A64B]',
    dialogClass: 'wacana-reader-4k-dark text-[#F9F6F8] border-[#D0A64B]/35',
    headerClass: 'bg-[#1D1420]/95 border-[#D0A64B]/22 text-[#FFFFFF]',
    progressTrackClass: 'bg-[#D0A64B]/15',
    progressFillClass: 'bg-gradient-to-r from-[#B38932] via-[#D0A64B] to-[#E6C77C]',
    surfaceClass: 'bg-[#221824]/92 border-[#D0A64B]/24',
    metaCardClass: 'bg-[#221824]/92 border-[#D0A64B]/26 text-[#FFFFFF]',
    mutedClass: 'text-[#E4DAE1]',
    accentClass: 'text-[#E6C77C]',
    hairlineClass: 'border-[#D0A64B]/22',
    dropCapClass: 'first-letter:text-[#E6C77C]',
    pullQuoteClass: 'border-[#D0A64B]/32 text-[#E6C77C]',
    monogramClass: 'border-[#D0A64B]/50 bg-[#541344] text-[#E6C77C]',
    primaryBtnClass: 'bg-[#D0A64B] text-[#17131A] hover:bg-[#E6C77C]',
    secondaryBtnClass:
      'border-[#D0A64B]/28 bg-[#221824] text-[#FFFFFF] hover:border-[#D0A64B] hover:text-[#E6C77C]',
    switcherBoxClass: 'border-[#D0A64B]/22 bg-[#251A28]',
    switcherActiveClass: 'bg-[#D0A64B] text-[#17131A] shadow-xs',
    switcherIdleClass: 'text-[#E4DAE1] hover:text-[#FFFFFF]',
    closingCardClass:
      'border-[#D0A64B]/45 bg-gradient-to-br from-[#27182B] via-[#541344] to-[#17131A] text-[#FFFFFF]',
  },
};

function InstagramGlyph({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function TikTokGlyph({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
    </svg>
  );
}

function copyTextSynchronously(text: string): boolean {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.className = 'sr-only';
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  } finally {
    textarea.remove();
  }
  return ok;
}

async function copyTextWithFallback(text: string) {
  const copiedSync = copyTextSynchronously(text);
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await Promise.race([
        navigator.clipboard.writeText(text),
        new Promise<void>((resolve) => window.setTimeout(resolve, 250)),
      ]);
      return;
    } catch {
      if (!copiedSync) {
        copyTextSynchronously(text);
      }
    }
  }
}

export function ArticleReaderModal({
  publication,
  motivationSettings,
  onClose,
  onToast,
}: {
  publication: Publication | null;
  motivationSettings?: MotivationSettings;
  onClose: () => void;
  onToast?: (title: string, desc?: string, variant?: 'default' | 'error') => void;
}) {
  const [photoIdx, setPhotoIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [readProgress, setReadProgress] = useState(0);
  const [activeMotivation, setActiveMotivation] = useState<ReadingMotivationItem | null>(null);
  const [motivationVisible, setMotivationVisible] = useState(false);

  const [readerTheme, setReaderTheme] = useState<ReaderTheme>(() => {
    try {
      const saved = window.localStorage.getItem(READER_THEME_KEY);
      if (saved === 'paper' || saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore storage access issues
    }
    return 'paper';
  });

  const [textSize, setTextSize] = useState<ReaderTextSize>(() => {
    try {
      const saved = window.localStorage.getItem(READER_SIZE_KEY);
      if (saved === 'normal' || saved === 'large') return saved;
    } catch {
      // ignore storage access issues
    }
    return 'normal';
  });

  const shareMenuRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const shownMilestonesRef = useRef<Set<MotivationMilestone>>(new Set());
  const hideMotivationTimerRef = useRef<number | null>(null);
  const clearMotivationTimerRef = useRef<number | null>(null);

  const motivations = useMemo(
    () => (publication ? resolveArticleMotivations(publication, motivationSettings) : []),
    [publication, motivationSettings]
  );

  function clearMotivationTimers() {
    if (hideMotivationTimerRef.current !== null) {
      window.clearTimeout(hideMotivationTimerRef.current);
      hideMotivationTimerRef.current = null;
    }
    if (clearMotivationTimerRef.current !== null) {
      window.clearTimeout(clearMotivationTimerRef.current);
      clearMotivationTimerRef.current = null;
    }
  }

  function dismissMotivationToast() {
    clearMotivationTimers();
    setMotivationVisible(false);
    clearMotivationTimerRef.current = window.setTimeout(() => {
      setActiveMotivation(null);
    }, 260);
  }

  useEffect(() => {
    setPhotoIdx(0);
    setCopied(false);
    setShareMenuOpen(false);
    setReadProgress(0);
    shownMilestonesRef.current = new Set();
    clearMotivationTimers();
    setMotivationVisible(false);
    setActiveMotivation(null);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
    return () => clearMotivationTimers();
  }, [publication?.id]);

  useEffect(() => {
    try {
      window.localStorage.setItem(READER_THEME_KEY, readerTheme);
    } catch {
      // ignore
    }
  }, [readerTheme]);

  useEffect(() => {
    try {
      window.localStorage.setItem(READER_SIZE_KEY, textSize);
    } catch {
      // ignore
    }
  }, [textSize]);

  useEffect(() => {
    if (!publication) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (shareMenuOpen) {
          setShareMenuOpen(false);
        } else {
          onClose();
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [publication, shareMenuOpen, onClose]);

  useEffect(() => {
    if (!shareMenuOpen) return;
    function handleOutsideClick(e: MouseEvent) {
      if (shareMenuRef.current && !shareMenuRef.current.contains(e.target as Node)) {
        setShareMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [shareMenuOpen]);

  if (!publication) return null;

  const themeStyle = READER_THEMES[readerTheme];
  const gallery =
    publication.gallery && publication.gallery.length > 0
      ? publication.gallery
      : [{ url: publication.image, caption: publication.title }];

  const activePhotoIdx = photoIdx % gallery.length;
  const currentPhoto = gallery[activePhotoIdx];
  const bodyBlocks = parseArticleBodyBlocks(publication.body);
  const firstParagraphIdx = bodyBlocks.findIndex((b) => b.type === 'paragraph');

  const readMinutes = estimateReadingMinutes(publication.body);
  const uploadDateLong = formatIndonesianLongDate(publication.publishedAt);
  const updatedDateLong = publication.updatedAt
    ? formatIndonesianLongDate(publication.updatedAt)
    : '';
  const hasMeaningfulUpdate = Boolean(
    publication.updatedAt &&
      updatedDateLong &&
      Math.abs(new Date(publication.updatedAt).getTime() - new Date(publication.publishedAt).getTime()) >
        60_000
  );
  const readCountViews = formatReadCount(publication.readCount, 'views');

  const closingMotivation = motivations.find((m) => m.milestone === 100) || null;

  const authorInitials =
    publication.authorName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('') || 'WR';

  const shareUrl = buildArticleShareUrl(
    typeof window !== 'undefined' ? window.location.origin : '',
    publication.slug
  );
  const shareLinks = buildShareLinks({
    title: publication.title,
    excerpt: publication.excerpt,
    url: shareUrl,
  });
  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  function triggerMilestoneMotivation(milestone: MotivationMilestone) {
    const matched = motivations.find((m) => m.milestone === milestone);
    if (!matched) return;
    clearMotivationTimers();
    setActiveMotivation(matched);
    setMotivationVisible(true);
    hideMotivationTimerRef.current = window.setTimeout(() => {
      setMotivationVisible(false);
      clearMotivationTimerRef.current = window.setTimeout(() => {
        setActiveMotivation(null);
      }, 280);
    }, 6800);
  }

  function handleScrollProgress() {
    const el = scrollContainerRef.current;
    if (!el) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll <= 0) {
      setReadProgress(100);
      return;
    }
    const pct = Math.min(100, Math.max(0, Math.round((el.scrollTop / maxScroll) * 100)));
    setReadProgress(pct);

    if (motivations.length === 0) return;

    // Auto-dismiss floating milestone toast once reader reaches the 100% closing reflection card
    if (pct >= 95 && activeMotivation) {
      dismissMotivationToast();
      return;
    }

    // Pick the highest crossed milestone not yet shown so rapid scrolling feels smooth & never repeats
    let nextMilestoneToTrigger: MotivationMilestone | null = null;
    for (const ms of SCROLL_MILESTONES) {
      if (pct >= ms && !shownMilestonesRef.current.has(ms)) {
        shownMilestonesRef.current.add(ms);
        nextMilestoneToTrigger = ms;
      }
    }
    if (nextMilestoneToTrigger !== null && pct < 95) {
      triggerMilestoneMotivation(nextMilestoneToTrigger);
    }
  }

  function handleCopyLink() {
    if (!publication) return;
    void copyTextWithFallback(shareUrl);
    setCopied(true);
    onToast?.('Tautan artikel disalin', publication.title);
    window.setTimeout(() => setCopied(false), 2200);
  }

  function handleShareSocialCaption(platform: 'Instagram' | 'TikTok') {
    if (!publication) return;
    void copyTextWithFallback(shareLinks.caption);
    setShareMenuOpen(false);
    onToast?.(
      `Caption & tautan disalin untuk ${platform}`,
      platform === 'Instagram'
        ? 'Tempelkan pada unggahan, Story, atau bio Instagram Anda.'
        : 'Tempelkan pada deskripsi video, Story, atau bio TikTok Anda.'
    );
  }

  async function handleNativeShare() {
    if (!publication || !canNativeShare) return;
    try {
      await navigator.share({
        title: publication.title,
        text: publication.excerpt || publication.title,
        url: shareUrl,
      });
      setShareMenuOpen(false);
    } catch {
      // user cancelled or native share unsupported in current frame
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 lg:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={publication.title}
    >
      <div
        className="fixed inset-0 bg-[#17131A]/85 backdrop-blur-md transition-opacity"
        onClick={onClose}
      />

      <article
        data-testid="article-reader-modal"
        data-reader-theme={readerTheme}
        className={`relative z-10 flex max-h-[92vh] w-full max-w-[960px] flex-col overflow-hidden rounded-2xl border shadow-2xl wacana-theme-smooth ${themeStyle.dialogClass}`}
      >
        {/* Sticky Editorial Reading Toolbar */}
        <header
          className={`relative border-b backdrop-blur-md wacana-theme-smooth ${themeStyle.headerClass}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6 sm:py-3.5">
            <div className="flex min-w-0 items-center gap-2 text-xs">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border wacana-icon-glossy text-[#D0A64B]">
                <BookOpen className="h-3.5 w-3.5" />
              </span>
              <span
                className={`font-semibold uppercase tracking-[0.14em] truncate ${themeStyle.accentClass}`}
              >
                {publication.category}
              </span>
              <span aria-hidden="true" className={themeStyle.mutedClass}>
                ·
              </span>
              <span className={`font-mono-tabular whitespace-nowrap ${themeStyle.mutedClass}`}>
                {readMinutes} mnt baca
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Reading Theme Switcher */}
              <div
                role="group"
                aria-label="Tema tampilan baca artikel"
                className={`flex items-center rounded-lg border p-0.5 ${themeStyle.switcherBoxClass}`}
              >
                {(['paper', 'light', 'dark'] as ReaderTheme[]).map((themeKey) => {
                  const item = READER_THEMES[themeKey];
                  const active = readerTheme === themeKey;
                  return (
                    <button
                      key={themeKey}
                      type="button"
                      onClick={() => setReaderTheme(themeKey)}
                      aria-pressed={active}
                      aria-label={`Tema baca ${item.label}`}
                      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        active ? item.switcherActiveClass : themeStyle.switcherIdleClass
                      }`}
                    >
                      <span
                        className={`h-2.5 w-2.5 rounded-full border ${item.swatchClass}`}
                        aria-hidden="true"
                      />
                      <span className="hidden sm:inline">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Font Comfort Size Toggle */}
              <button
                type="button"
                onClick={() => setTextSize((prev) => (prev === 'normal' ? 'large' : 'normal'))}
                aria-pressed={textSize === 'large'}
                aria-label={
                  textSize === 'large'
                    ? 'Perkecil ukuran teks artikel'
                    : 'Perbesar ukuran teks artikel'
                }
                title={textSize === 'large' ? 'Ukuran teks: Besar' : 'Ukuran teks: Nyaman'}
                className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${themeStyle.secondaryBtnClass}`}
              >
                <Type className="h-3.5 w-3.5 wacana-icon-shine" />
                <span className="font-mono-tabular">{textSize === 'large' ? 'A+' : 'A'}</span>
              </button>

              {/* Share Menu */}
              <div ref={shareMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setShareMenuOpen((prev) => !prev)}
                  aria-expanded={shareMenuOpen}
                  aria-haspopup="menu"
                  aria-label="Bagikan artikel"
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 sm:px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                    shareMenuOpen ? themeStyle.primaryBtnClass : themeStyle.secondaryBtnClass
                  }`}
                >
                  <Share2 className="h-3.5 w-3.5 wacana-icon-shine" />
                  <span className="hidden sm:inline">Bagikan</span>
                </button>

                {shareMenuOpen && (
                  <div
                    role="menu"
                    aria-label="Opsi bagikan artikel"
                    className="absolute right-0 top-full z-30 mt-2 w-72 rounded-xl border border-[#D0A64B]/40 bg-[#17131A] p-3 text-[#FFFFFF] shadow-2xl"
                  >
                    <p className="px-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#D0A64B]">
                      Bagikan Artikel
                    </p>
                    <p className="mt-1 truncate rounded-md border border-[#D0A64B]/22 bg-[#221824] px-2.5 py-1.5 font-mono-tabular text-[11px] text-[#FFFFFF]/80">
                      {shareUrl}
                    </p>

                    <div className="mt-2.5 space-y-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleCopyLink}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-[#FFFFFF] transition-colors hover:bg-[#541344] hover:text-[#D0A64B]"
                      >
                        <span className="inline-flex items-center gap-2">
                          {copied ? (
                            <Check className="h-4 w-4 text-emerald-400" />
                          ) : (
                            <Copy className="h-4 w-4 text-[#D0A64B] wacana-icon-shine" />
                          )}
                          <span>{copied ? 'Tautan Disalin!' : 'Salin Tautan Artikel'}</span>
                        </span>
                      </button>

                      <a
                        href={shareLinks.whatsapp}
                        target="_blank"
                        rel="noopener noreferrer"
                        role="menuitem"
                        onClick={() => setShareMenuOpen(false)}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#541344] hover:text-[#D0A64B]"
                      >
                        <span className="inline-flex items-center gap-2">
                          <MessageCircle className="h-4 w-4 text-emerald-400 wacana-icon-shine" />
                          <span>Bagikan ke WhatsApp</span>
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 opacity-70" />
                      </a>

                      <a
                        href={shareLinks.instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        role="menuitem"
                        onClick={() => {
                          void handleShareSocialCaption('Instagram');
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#541344] hover:text-[#D0A64B]"
                      >
                        <span className="inline-flex items-center gap-2">
                          <InstagramGlyph className="h-4 w-4 text-pink-400 wacana-icon-shine" />
                          <span>Bagikan ke Instagram</span>
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 opacity-70" />
                      </a>

                      <a
                        href={shareLinks.tiktok}
                        target="_blank"
                        rel="noopener noreferrer"
                        role="menuitem"
                        onClick={() => {
                          void handleShareSocialCaption('TikTok');
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#541344] hover:text-[#D0A64B]"
                      >
                        <span className="inline-flex items-center gap-2">
                          <TikTokGlyph className="h-4 w-4 text-cyan-300 wacana-icon-shine" />
                          <span>Bagikan ke TikTok</span>
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 opacity-70" />
                      </a>

                      <a
                        href={shareLinks.telegram}
                        target="_blank"
                        rel="noopener noreferrer"
                        role="menuitem"
                        onClick={() => setShareMenuOpen(false)}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#541344] hover:text-[#D0A64B]"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Send className="h-4 w-4 text-sky-400 wacana-icon-shine" />
                          <span>Bagikan ke Telegram</span>
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 opacity-70" />
                      </a>

                      <a
                        href={shareLinks.twitter}
                        target="_blank"
                        rel="noopener noreferrer"
                        role="menuitem"
                        onClick={() => setShareMenuOpen(false)}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#541344] hover:text-[#D0A64B]"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Share2 className="h-4 w-4 text-[#D0A64B] wacana-icon-shine" />
                          <span>Bagikan ke X (Twitter)</span>
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 opacity-70" />
                      </a>

                      <a
                        href={shareLinks.facebook}
                        target="_blank"
                        rel="noopener noreferrer"
                        role="menuitem"
                        onClick={() => setShareMenuOpen(false)}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#541344] hover:text-[#D0A64B]"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Share2 className="h-4 w-4 text-blue-400 wacana-icon-shine" />
                          <span>Bagikan ke Facebook</span>
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 opacity-70" />
                      </a>

                      {canNativeShare && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleNativeShare}
                          className="flex w-full items-center justify-between border-t border-[#D0A64B]/20 px-2.5 pt-2.5 pb-1.5 text-left text-xs font-medium text-[#D0A64B] transition-colors hover:text-[#FFFFFF]"
                        >
                          <span className="inline-flex items-center gap-2">
                            <Share2 className="h-4 w-4" />
                            <span>Bagikan via Perangkat…</span>
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup artikel"
                className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${themeStyle.secondaryBtnClass}`}
              >
                <X className="h-4 w-4 wacana-icon-shine" />
              </button>
            </div>
          </div>

          {/* Reading depth progress track */}
          <div className={`h-[3px] w-full ${themeStyle.progressTrackClass}`} aria-hidden="true">
            <div
              className={`h-full transition-all duration-150 ${themeStyle.progressFillClass}`}
              style={{ width: `${readProgress}%` }}
            />
          </div>
        </header>

        {/* Scrollable Editorial Sheet */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScrollProgress}
          className="overflow-y-auto px-5 py-7 sm:px-10 sm:py-10 lg:px-16 scroll-soft wacana-prose-hd"
        >
          {/* Editorial Masthead */}
          <div className="mx-auto max-w-[66ch]">
            <div
              className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold uppercase tracking-[0.16em] ${themeStyle.accentClass}`}
            >
              <span>{publication.kicker || publication.category}</span>
              <span aria-hidden="true" className={themeStyle.mutedClass}>
                ·
              </span>
              <span className={`font-mono-tabular ${themeStyle.mutedClass}`}>
                {readMinutes} menit baca
              </span>
            </div>

            <h1 className="wacana-article-title-hd mt-3.5 text-[1.75rem] font-bold sm:text-[2.28rem] lg:text-[2.6rem] text-balance">
              {publication.title}
            </h1>

            {publication.excerpt && (
              <p
                className={`wacana-article-lead-hd mt-4 text-[16.5px] sm:text-[18.5px] ${themeStyle.mutedClass}`}
              >
                {publication.excerpt}
              </p>
            )}

            {/* Lengkap: Nama Pengarang, Tanggal Perilisan, Terakhir Diperbarui, dan Jumlah Tayangan */}
            <section
              aria-label="Informasi artikel"
              data-testid="article-info-panel"
              className={`mt-6 rounded-xl border p-4 sm:p-5 wacana-theme-smooth ${themeStyle.metaCardClass}`}
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`font-editorial flex h-11 w-11 shrink-0 items-center justify-center rounded-full border text-sm font-bold wacana-icon-glossy ${themeStyle.monogramClass}`}
                >
                  {authorInitials}
                </div>
                <div className="min-w-0 flex-1 space-y-3">
                  <div>
                    <p className="flex flex-wrap items-center gap-1.5 text-sm leading-snug">
                      <UserPen className={`h-3.5 w-3.5 shrink-0 ${themeStyle.accentClass} wacana-icon-shine`} />
                      <span className={themeStyle.mutedClass}>Ditulis oleh:</span>
                      <strong className="font-bold">{publication.authorName}</strong>
                    </p>
                    <p className={`mt-0.5 text-xs leading-relaxed ${themeStyle.mutedClass}`}>
                      {publication.authorRole}
                      {publication.contributors?.trim() ? ` · Kontributor: ${publication.contributors.trim()}` : ''}
                    </p>
                  </div>

                  <div
                    className={`grid gap-3 border-t pt-3.5 grid-cols-1 ${
                      hasMeaningfulUpdate ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'
                    } ${themeStyle.hairlineClass}`}
                  >
                    <div className="flex items-start gap-2 text-xs">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border wacana-icon-glossy text-[#D0A64B]">
                        <CalendarDays className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className={`text-[10px] font-bold uppercase tracking-[0.14em] ${themeStyle.mutedClass}`}>
                          Tanggal Terbit
                        </p>
                        <p data-testid="article-publish-date" className="font-semibold leading-snug">
                          {uploadDateLong}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2 text-xs">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border wacana-icon-glossy text-[#D0A64B]">
                        <Eye className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className={`text-[10px] font-bold uppercase tracking-[0.14em] ${themeStyle.mutedClass}`}>
                          Jumlah Tayangan
                        </p>
                        <p data-testid="reader-read-count" className={`font-mono-tabular font-semibold leading-snug ${themeStyle.accentClass}`}>
                          {readCountViews}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2 text-xs">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border wacana-icon-glossy text-[#D0A64B]">
                        <Clock className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className={`text-[10px] font-bold uppercase tracking-[0.14em] ${themeStyle.mutedClass}`}>
                          Estimasi Baca
                        </p>
                        <p className="font-mono-tabular font-semibold leading-snug">
                          {readMinutes} menit
                        </p>
                      </div>
                    </div>

                    {hasMeaningfulUpdate && (
                      <div className="flex items-start gap-2 text-xs">
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border wacana-icon-glossy text-[#D0A64B]">
                          <History className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0">
                          <p className={`text-[10px] font-bold uppercase tracking-[0.14em] ${themeStyle.mutedClass}`}>
                            Terakhir diperbarui
                          </p>
                          <p data-testid="article-updated-date" className="font-semibold leading-snug">
                            {updatedDateLong}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Curated Photo Gallery Showcase */}
          <figure className="mx-auto mt-8 max-w-[780px]">
            <div className={`relative overflow-hidden rounded-2xl border shadow-lg ${themeStyle.hairlineClass}`}>
              <ArticlePhoto
                src={currentPhoto.url}
                alt={currentPhoto.caption}
                mode="reader"
                fallbackLabel={publication.category}
              />
              {gallery.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Foto sebelumnya"
                    onClick={() => setPhotoIdx((p) => (p - 1 + gallery.length) % gallery.length)}
                    className="absolute left-3 top-1/2 z-20 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border text-[#FFFFFF] wacana-icon-glossy hover:text-[#D0A64B]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Foto berikutnya"
                    onClick={() => setPhotoIdx((p) => (p + 1) % gallery.length)}
                    className="absolute right-3 top-1/2 z-20 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border text-[#FFFFFF] wacana-icon-glossy hover:text-[#D0A64B]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>

            <figcaption
              className={`mt-2.5 flex flex-wrap items-baseline justify-between gap-3 text-xs ${themeStyle.mutedClass}`}
            >
              <span className="italic leading-relaxed">
                Fig. {activePhotoIdx + 1} — {currentPhoto.caption}
              </span>
              {gallery.length > 1 && (
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono-tabular">
                    Foto {activePhotoIdx + 1}/{gallery.length}
                  </span>
                  <div className="flex items-center gap-1">
                    {gallery.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setPhotoIdx(idx)}
                        aria-label={`Lihat foto ${idx + 1}`}
                        className={`h-1.5 rounded-full transition-all ${
                          idx === activePhotoIdx
                            ? 'w-4 bg-[#6B183F] dark:bg-[#D0A64B]'
                            : 'w-1.5 bg-current opacity-30 hover:opacity-65'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </figcaption>
          </figure>

          {/* Editorial Long-Form Body Prose */}
          <div
            data-testid="article-prose-body"
            className={`wacana-article-prose-hd mx-auto mt-9 max-w-[64ch] space-y-6 sm:space-y-7 ${
              textSize === 'large'
                ? 'is-large text-[18.5px] sm:text-[20.5px]'
                : 'text-[16.5px] sm:text-[17.75px]'
            }`}
          >
            {bodyBlocks.map((block, idx) => {
              if (block.type === 'heading') {
                return (
                  <h2
                    key={idx}
                    className={`wacana-article-subheading-hd pt-4 text-xl font-bold sm:text-[1.5rem] ${themeStyle.accentClass}`}
                  >
                    {block.text}
                  </h2>
                );
              }

              if (block.type === 'quote') {
                return (
                  <blockquote
                    key={idx}
                    className={`wacana-article-quote-hd my-7 border-y py-5 text-center text-lg italic sm:text-xl ${themeStyle.pullQuoteClass}`}
                  >
                    “{block.text}”
                  </blockquote>
                );
              }

              if (block.type === 'list') {
                const ListTag = block.ordered ? 'ol' : 'ul';
                return (
                  <ListTag
                    key={idx}
                    className={`space-y-3 pl-6 ${
                      block.ordered ? 'list-decimal' : 'list-disc'
                    } marker:font-semibold`}
                  >
                    {block.items.map((item, itemIdx) => (
                      <li key={itemIdx} className="pl-1.5 leading-[1.86]">
                        {item}
                      </li>
                    ))}
                  </ListTag>
                );
              }

              return (
                <p
                  key={idx}
                  className={
                    idx === firstParagraphIdx
                      ? `first-letter:font-editorial first-letter:float-left first-letter:mr-3.5 first-letter:mt-1 first-letter:text-[3.55rem] first-letter:font-bold first-letter:leading-[0.8] ${themeStyle.dropCapClass}`
                      : ''
                  }
                >
                  {block.text}
                </p>
              );
            })}

            {publication.pullQuote && (
              <blockquote
                className={`wacana-article-quote-hd my-9 border-y py-6 text-center text-xl italic sm:text-2xl ${themeStyle.pullQuoteClass}`}
              >
                “{publication.pullQuote}”
              </blockquote>
            )}

            <div className="flex items-center justify-center gap-3 pt-2 opacity-65" aria-hidden="true">
              <span className={`h-px w-12 border-t ${themeStyle.hairlineClass}`} />
              <span className={`text-xs ${themeStyle.accentClass}`}>✦</span>
              <span className={`h-px w-12 border-t ${themeStyle.hairlineClass}`} />
            </div>

            {/* Dynamic Reading Motivation 100% Closing Reflection */}
            {closingMotivation && (
              <aside
                aria-label="Refleksi penutup artikel"
                data-testid="article-closing-motivation"
                className={`mt-6 rounded-2xl border p-6 sm:p-7 shadow-lg ${themeStyle.closingCardClass}`}
              >
                <div className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border wacana-icon-glossy-gold text-[#17131A]">
                    <Sparkles className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#D0A64B]">
                      <span>Refleksi Penutup Bacaan</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">100%</span>
                    </div>
                    <p className="font-editorial mt-2 text-lg sm:text-xl italic leading-relaxed text-[#FFFFFF]">
                      “{closingMotivation.text}”
                    </p>
                  </div>
                </div>
              </aside>
            )}

            {/* End-of-article Summary & Share Section */}
            <div className={`mt-8 rounded-xl border p-5 sm:p-6 ${themeStyle.surfaceClass}`}>
              <div
                className={`mb-4 flex flex-wrap items-center justify-between gap-2 border-b pb-3 text-xs ${themeStyle.hairlineClass} ${themeStyle.mutedClass}`}
              >
                <span>
                  Tanggal Terbit: <strong className="font-semibold">{uploadDateLong}</strong>
                  {hasMeaningfulUpdate ? ` · Diperbarui ${updatedDateLong}` : ''}
                </span>
                <span className={`font-mono-tabular font-semibold ${themeStyle.accentClass}`}>
                  {readCountViews} · {readMinutes} mnt baca
                </span>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p
                    className={`text-xs font-bold uppercase tracking-[0.14em] ${themeStyle.accentClass}`}
                  >
                    Bagikan Bacaan Ini
                  </p>
                  <p className={`mt-0.5 text-xs ${themeStyle.mutedClass}`}>
                    Salin tautan artikel atau sebarkan ke jaringan pelajar dan media sosial.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${themeStyle.secondaryBtnClass}`}
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Copy className={`h-3.5 w-3.5 ${themeStyle.accentClass} wacana-icon-shine`} />
                    )}
                    <span>{copied ? 'Disalin' : 'Salin Tautan'}</span>
                  </button>
                  <a
                    href={shareLinks.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${themeStyle.primaryBtnClass}`}
                  >
                    <MessageCircle className="h-3.5 w-3.5 wacana-icon-shine" />
                    <span>WhatsApp</span>
                  </a>
                  <a
                    href={shareLinks.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      void handleShareSocialCaption('Instagram');
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${themeStyle.secondaryBtnClass}`}
                  >
                    <InstagramGlyph className="h-3.5 w-3.5 text-pink-500 wacana-icon-shine" />
                    <span>Instagram</span>
                  </a>
                  <a
                    href={shareLinks.tiktok}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      void handleShareSocialCaption('TikTok');
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${themeStyle.secondaryBtnClass}`}
                  >
                    <TikTokGlyph className="h-3.5 w-3.5 wacana-icon-shine" />
                    <span>TikTok</span>
                  </a>
                  <a
                    href={shareLinks.telegram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${themeStyle.secondaryBtnClass}`}
                  >
                    <Send className="h-3.5 w-3.5 wacana-icon-shine" />
                    <span>Telegram</span>
                  </a>
                  <a
                    href={shareLinks.twitter}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${themeStyle.secondaryBtnClass}`}
                  >
                    <span>X</span>
                    <ArrowUpRight className="h-3 w-3 opacity-70" />
                  </a>
                  <a
                    href={shareLinks.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${themeStyle.secondaryBtnClass}`}
                  >
                    <span>Facebook</span>
                    <ArrowUpRight className="h-3 w-3 opacity-70" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Non-Intrusive Dynamic Reading Motivation Floating Card (20/40/60/80%) */}
        {activeMotivation && (
          <div
            role="status"
            aria-live="polite"
            data-testid="dynamic-motivation-toast"
            className={`pointer-events-none absolute inset-x-3 bottom-3 z-30 flex justify-end sm:inset-x-6 sm:bottom-5 transition-opacity duration-300 ${
              motivationVisible ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <div className="pointer-events-auto animate-motivation-in flex w-full max-w-md items-start gap-3 rounded-xl border border-[#D0A64B]/45 bg-[#17131A]/95 p-3.5 text-[#FFFFFF] shadow-2xl backdrop-blur-md">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border wacana-icon-glossy-gold text-[#17131A]">
                <Sparkles className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#D0A64B]">
                    {getMilestoneStageLabel(activeMotivation.milestone)} · {activeMotivation.milestone}%
                  </span>
                  <button
                    type="button"
                    onClick={dismissMotivationToast}
                    aria-label="Tutup motivasi membaca"
                    className="rounded p-0.5 text-[#DCD0D9] hover:text-[#D0A64B]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-1 text-xs sm:text-[13px] leading-relaxed text-[#FFFFFF]/95">
                  {activeMotivation.text}
                </p>
              </div>
            </div>
          </div>
        )}
      </article>
    </div>
  );
}
