import { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';
import {
  DEFAULT_PUBLICATION_IMAGE,
  detectImageOrientation,
  sanitizeImageSource,
  type ImageOrientation,
} from '../lib/wacana-utils.ts';

interface ArticlePhotoProps {
  src: string;
  alt: string;
  mode: 'hero' | 'card' | 'spotlight' | 'reader';
  fallbackLabel?: string;
  className?: string;
  onOrientationDetected?: (orientation: ImageOrientation, width: number, height: number) => void;
}

function EditorialGradientOverlay({ mode }: { mode: ArticlePhotoProps['mode'] }) {
  if (mode === 'hero') {
    return (
      <>
        <div
          className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-tr from-[#541344]/55 via-transparent to-[#d0a64b]/18"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#17131a]/94 via-[#541344]/40 to-[#17131a]/25 sm:bg-gradient-to-r sm:from-[#17131a]/90 sm:via-[#541344]/46 sm:to-transparent"
          aria-hidden="true"
        />
      </>
    );
  }

  if (mode === 'reader') {
    return (
      <>
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[15] h-20 bg-gradient-to-t from-[#17131a]/28 via-[#17131a]/8 to-transparent"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 z-[15] ring-1 ring-inset ring-[#d0a64b]/30"
          aria-hidden="true"
        />
      </>
    );
  }

  if (mode === 'spotlight') {
    return (
      <>
        <div
          className="pointer-events-none absolute inset-0 z-[15] bg-gradient-to-br from-[#d0a64b]/16 via-transparent to-[#541344]/45"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 z-[15] bg-gradient-to-t from-[#17131a]/82 via-[#541344]/24 to-transparent"
          aria-hidden="true"
        />
      </>
    );
  }

  return (
    <>
      <div
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-tr from-[#541344]/42 via-transparent to-[#d0a64b]/16 transition-opacity duration-300 group-hover:opacity-90"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#17131a]/88 via-[#541344]/25 to-[#17131a]/15"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 z-10 ring-1 ring-inset ring-[#d0a64b]/18"
        aria-hidden="true"
      />
    </>
  );
}

function CrispPortraitBackdrop() {
  return (
    <>
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_22%_18%,rgba(208,166,75,0.22),transparent_54%),radial-gradient(circle_at_80%_84%,rgba(139,49,95,0.28),transparent_56%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 pattern-islamic opacity-45"
        aria-hidden="true"
      />
    </>
  );
}

export function ArticlePhoto({
  src,
  alt,
  mode,
  fallbackLabel = 'WACANA',
  className = '',
  onOrientationDetected,
}: ArticlePhotoProps) {
  const safeSrc = sanitizeImageSource(src, DEFAULT_PUBLICATION_IMAGE);
  const [orientation, setOrientation] = useState<ImageOrientation>('landscape');
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
    setOrientation('landscape');
  }, [safeSrc]);

  function handleLoad(e: React.SyntheticEvent<HTMLImageElement>) {
    const img = e.currentTarget;
    const detected = detectImageOrientation(img.naturalWidth, img.naturalHeight);
    setOrientation(detected);
    onOrientationDetected?.(detected, img.naturalWidth, img.naturalHeight);
  }

  if (hasError) {
    return (
      <div
        className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#6b183f] via-[#541344] to-[#17131a] p-6 text-center text-[#d0a64b] ${className}`}
      >
        <CrispPortraitBackdrop />
        <BookOpen className="relative z-10 mb-2 h-8 w-8 opacity-90 wacana-icon-shine" />
        <span className="relative z-10 font-editorial text-sm">{fallbackLabel}</span>
      </div>
    );
  }

  const isPortrait = orientation === 'portrait';
  const loadingStrategy = mode === 'card' || mode === 'spotlight' ? 'lazy' : 'eager';

  if (mode === 'reader') {
    if (isPortrait) {
      return (
        <div className="relative flex min-h-[280px] max-h-[72vh] w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#6b183f] via-[#541344] to-[#17131a] px-4 py-3">
          <CrispPortraitBackdrop />
          <img
            src={safeSrc}
            alt={alt}
            loading={loadingStrategy}
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={handleLoad}
            onError={() => setHasError(true)}
            className={`relative z-10 max-h-[70vh] w-auto max-w-full rounded-lg border border-[#d0a64b]/25 object-contain shadow-2xl ${className}`}
          />
          <EditorialGradientOverlay mode="reader" />
        </div>
      );
    }

    return (
      <div className="relative w-full overflow-hidden bg-gradient-to-br from-[#541344] via-[#2b1025] to-[#17131a]">
        <img
          src={safeSrc}
          alt={alt}
          loading={loadingStrategy}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={handleLoad}
          onError={() => setHasError(true)}
          className={`aspect-[16/9] max-h-[520px] w-full object-cover ${className}`}
        />
        <EditorialGradientOverlay mode="reader" />
      </div>
    );
  }

  if (mode === 'spotlight') {
    if (isPortrait) {
      return (
        <div className="relative flex min-h-[260px] max-h-[420px] w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#6b183f] via-[#541344] to-[#17131a] px-4 py-3">
          <CrispPortraitBackdrop />
          <img
            src={safeSrc}
            alt={alt}
            loading={loadingStrategy}
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={handleLoad}
            onError={() => setHasError(true)}
            className={`relative z-10 max-h-[396px] w-auto max-w-full rounded-md border border-[#d0a64b]/25 object-contain shadow-xl ${className}`}
          />
          <EditorialGradientOverlay mode="spotlight" />
        </div>
      );
    }

    return (
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-gradient-to-br from-[#541344] via-[#2a1123] to-[#17131a]">
        <img
          src={safeSrc}
          alt={alt}
          loading={loadingStrategy}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={handleLoad}
          onError={() => setHasError(true)}
          className={`h-full w-full object-cover ${className}`}
        />
        <EditorialGradientOverlay mode="spotlight" />
      </div>
    );
  }

  if (isPortrait) {
    return (
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#6b183f] via-[#541344] to-[#17131a] p-2">
        <CrispPortraitBackdrop />
        <img
          src={safeSrc}
          alt={alt}
          loading={loadingStrategy}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={handleLoad}
          onError={() => setHasError(true)}
          className={`relative z-10 h-full w-auto max-w-full rounded-sm object-contain shadow-lg ${className}`}
        />
        <EditorialGradientOverlay mode={mode} />
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-[#541344] via-[#2b1025] to-[#17131a]">
      <img
        src={safeSrc}
        alt={alt}
        loading={loadingStrategy}
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={handleLoad}
        onError={() => setHasError(true)}
        className={`h-full w-full object-cover ${className}`}
      />
      <EditorialGradientOverlay mode={mode} />
    </div>
  );
}
