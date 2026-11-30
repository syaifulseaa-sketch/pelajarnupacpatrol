import { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';

interface PWAInstallButtonProps {
  compact?: boolean;
  className?: string;
}

export function PWAInstallButton({ compact = false, className = '' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setShowIOSGuide(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showIOSGuide]);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label="Pasang aplikasi WACANA"
        className={`wacana-icon-glossy inline-flex items-center justify-center gap-1.5 rounded-md border px-2.5 sm:px-3 py-1 sm:py-1.5 text-xs font-semibold text-[#D0A64B] whitespace-nowrap shrink-0 ${className}`}
      >
        <Download className="h-3.5 w-3.5 shrink-0 wacana-icon-shine" />
        <span>{compact ? 'Pasang' : 'Pasang Aplikasi'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="Panduan pasang aplikasi di iPhone atau iPad"
          className={`wacana-icon-glossy inline-flex items-center justify-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-semibold text-[#D0A64B] whitespace-nowrap shrink-0 ${className}`}
        >
          <Download className="h-3.5 w-3.5 shrink-0 wacana-icon-shine" />
          <span>{compact ? 'Pasang' : 'Pasang di iOS'}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#17131A]/75 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-label="Panduan pemasangan aplikasi iOS"
          >
            <div className="w-full max-w-sm rounded-2xl border border-[#D0A64B]/35 bg-[#17131A] p-6 text-[#FFFFFF] shadow-2xl">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-mono-tabular uppercase tracking-[0.14em] text-[#D0A64B]">
                    Aplikasi Luring WACANA
                  </p>
                  <h3 className="mt-1 font-editorial text-lg font-bold text-[#FFFFFF]">
                    Pasang di iPhone / iPad
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Tutup panduan iOS"
                  className="wacana-icon-glossy flex h-8 w-8 items-center justify-center rounded-lg border text-[#FFFFFF] hover:text-[#D0A64B]"
                >
                  <X className="h-4 w-4 wacana-icon-shine" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#FFFFFF]/85">
                <li className="flex items-center gap-2">
                  <span className="font-mono-tabular font-bold text-[#D0A64B]">1.</span>
                  <span>
                    Ketuk tombol <strong className="text-[#D0A64B]">Bagikan</strong> (
                    <Share className="inline h-3.5 w-3.5 text-[#D0A64B]" />) pada bilah Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono-tabular font-bold text-[#D0A64B]">2.</span>
                  <span>
                    Gulir ke bawah lalu pilih <strong className="text-[#D0A64B]">Tambahkan ke Layar Utama</strong>.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="wacana-icon-glossy-gold mt-5 w-full rounded-lg border py-2 text-xs font-bold uppercase tracking-[0.12em] text-[#17131A]"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
