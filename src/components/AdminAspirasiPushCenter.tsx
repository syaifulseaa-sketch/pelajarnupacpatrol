import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BellRing,
  CheckCircle2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { BrowserPushPermission } from '../hooks/useAspirasiPushNotifications.ts';
import { formatRelativeTimeId } from '../lib/aspirasi-notifications.ts';
import type { AspirasiItem } from '../types/wacana.ts';

interface AdminAspirasiBellButtonProps {
  unrespondedItems: AspirasiItem[];
  permission: BrowserPushPermission;
  soundEnabled: boolean;
  streamConnected: boolean;
  onRequestPermission: () => Promise<BrowserPushPermission>;
  onToggleSound: () => void;
  onSelectAspirasi: (itemId: string) => void;
  onOpenAllAspirasi: () => void;
}

export function AdminAspirasiBellButton({
  unrespondedItems,
  permission,
  soundEnabled,
  streamConnected,
  onRequestPermission,
  onToggleSound,
  onSelectAspirasi,
  onOpenAllAspirasi,
}: AdminAspirasiBellButtonProps) {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!popoverOpen) return;
    function onDocMouseDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setPopoverOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setPopoverOpen(false);
    }
    document.addEventListener('mousedown', onDocMouseDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocMouseDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [popoverOpen]);

  const count = unrespondedItems.length;
  const permissionLabel =
    permission === 'granted'
      ? 'Push Browser Aktif'
      : permission === 'denied'
        ? 'Notifikasi Diblokir'
        : permission === 'unsupported'
          ? 'Tidak Didukung'
          : 'Push Browser Belum Aktif';

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setPopoverOpen((prev) => !prev)}
        aria-expanded={popoverOpen}
        aria-haspopup="dialog"
        aria-label={`Notifikasi aspirasi belum ditanggapi (${count})`}
        className={`wacana-icon-glossy relative flex h-9 items-center gap-2 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
          count > 0
            ? 'border-amber-400/65 text-[#FFFFFF]'
            : 'text-[#FFFFFF]/90 hover:text-[#D0A64B]'
        }`}
      >
        {count > 0 ? (
          <BellRing className="wacana-icon-shine h-4 w-4 text-[#D0A64B]" />
        ) : (
          <Bell className="wacana-icon-shine h-4 w-4 text-[#D0A64B]" />
        )}
        <span className="hidden sm:inline">Notifikasi</span>
        {count > 0 && (
          <span className="font-mono-tabular inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1.5 text-[11px] font-bold text-[#17131A]">
            {count}
          </span>
        )}
      </button>

      {popoverOpen && (
        <div
          role="dialog"
          aria-label="Pusat Notifikasi Aspirasi"
          className="fixed inset-x-3 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 z-50 sm:w-96 rounded-xl border border-[#D0A64B]/40 bg-[#17131A] text-[#FFFFFF] shadow-2xl overflow-hidden"
        >
          <div className="flex items-center justify-between border-b border-[#D0A64B]/20 bg-[#221626] px-4 py-3">
            <div>
              <p className="text-[11px] font-mono-tabular uppercase tracking-[0.14em] text-[#D0A64B]">
                Pusat Peringatan Aspirasi
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#FFFFFF]/70">
                <span
                  className={`h-2 w-2 rounded-full ${
                    streamConnected ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                <span>{streamConnected ? 'Kanal Live Aktif' : 'Menghubungkan ulang…'}</span>
                <span aria-hidden="true">·</span>
                <span>{permissionLabel}</span>
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onToggleSound}
                aria-label={soundEnabled ? 'Bisukan suara notifikasi' : 'Aktifkan suara notifikasi'}
                title={soundEnabled ? 'Suara aktif' : 'Suara dibisukan'}
                className="wacana-icon-glossy flex h-8 w-8 items-center justify-center rounded-md border text-[#D0A64B]"
              >
                {soundEnabled ? <Volume2 className="wacana-icon-shine h-4 w-4" /> : <VolumeX className="wacana-icon-shine h-4 w-4 opacity-60" />}
              </button>
              <button
                type="button"
                onClick={() => setPopoverOpen(false)}
                aria-label="Tutup panel notifikasi"
                className="wacana-icon-glossy flex h-8 w-8 items-center justify-center rounded-md border text-[#FFFFFF]/80 hover:text-[#D0A64B]"
              >
                <X className="wacana-icon-shine h-4 w-4" />
              </button>
            </div>
          </div>

          {permission === 'default' && (
            <div className="flex items-center justify-between gap-3 border-b border-[#D0A64B]/15 bg-[#541344]/65 px-4 py-2.5">
              <p className="text-[11px] leading-snug text-[#FFFFFF]/85">
                Aktifkan notifikasi browser agar peringatan muncul meski tab sedang diminimalkan.
              </p>
              <button
                type="button"
                onClick={() => void onRequestPermission()}
                className="wacana-icon-glossy-gold shrink-0 rounded-md px-2.5 py-1.5 text-[11px] font-bold text-[#17131A]"
              >
                Aktifkan
              </button>
            </div>
          )}

          {permission === 'denied' && (
            <div className="border-b border-rose-500/20 bg-rose-950/35 px-4 py-2 text-[11px] text-rose-200">
              Izin notifikasi browser saat ini diblokir. Peringatan tetap tampil langsung di konsol admin.
            </div>
          )}

          <div className="max-h-80 overflow-y-auto divide-y divide-[#D0A64B]/15 scroll-soft">
            {count === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-8 text-center">
                <CheckCircle2 className="h-7 w-7 text-emerald-400" />
                <p className="mt-2 text-sm font-semibold text-[#FFFFFF]">
                  Semua aspirasi sudah ditanggapi
                </p>
                <p className="mt-1 text-xs text-[#FFFFFF]/65">
                  Peringatan push otomatis muncul jika ada aspirasi baru dari formulir publik.
                </p>
              </div>
            ) : (
              unrespondedItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setPopoverOpen(false);
                    onSelectAspirasi(item.id);
                  }}
                  className="flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors hover:bg-[#541344]/55"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono-tabular font-bold text-amber-300">
                      {item.trackingCode} · {item.category}
                    </span>
                    <span className="font-mono-tabular text-[#FFFFFF]/60 shrink-0">
                      {formatRelativeTimeId(item.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#FFFFFF]">
                    {item.name} — Belum ditanggapi
                  </p>
                  <p className="line-clamp-2 text-xs text-[#FFFFFF]/75">{item.message}</p>
                </button>
              ))
            )}
          </div>

          <div className="border-t border-[#D0A64B]/20 bg-[#221626] px-4 py-2.5 flex items-center justify-between">
            <span className="font-mono-tabular text-[11px] text-[#FFFFFF]/70">
              {count} menunggu tindak lanjut
            </span>
            <button
              type="button"
              onClick={() => {
                setPopoverOpen(false);
                onOpenAllAspirasi();
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#D0A64B] hover:underline"
            >
              <span>Kelola Aspirasi</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

interface AdminAspirasiAlertBannerProps {
  unrespondedItems: AspirasiItem[];
  permission: BrowserPushPermission;
  onRequestPermission: () => Promise<BrowserPushPermission>;
  onOpenAspirasi: (targetId?: string) => void;
  onDismiss: () => void;
}

export function AdminAspirasiAlertBanner({
  unrespondedItems,
  permission,
  onRequestPermission,
  onOpenAspirasi,
  onDismiss,
}: AdminAspirasiAlertBannerProps) {
  if (unrespondedItems.length === 0) return null;
  const newest = unrespondedItems[0];

  return (
    <div
      role="alert"
      className="rounded-2xl border border-amber-400/50 bg-gradient-to-r from-[#541344] via-[#6B183F] to-[#17131A] p-4 shadow-lg"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3 min-w-0">
          <div className="wacana-icon-glossy flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-400/45 text-amber-300">
            <AlertTriangle className="wacana-icon-shine h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-amber-300">
              Peringatan Aspirasi Baru · {unrespondedItems.length} Belum Ditanggapi
            </p>
            <p className="mt-1 text-sm font-medium text-[#FFFFFF] truncate">
              {newest.trackingCode} dari {newest.name} ({newest.category}) — “{newest.message}”
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {permission === 'default' && (
            <button
              type="button"
              onClick={() => void onRequestPermission()}
              className="rounded-lg border border-[#D0A64B]/40 bg-[#17131A] px-3 py-1.5 text-xs font-semibold text-[#D0A64B] hover:border-[#D0A64B]"
            >
              Aktifkan Push Browser
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenAspirasi(newest.id)}
            className="wacana-icon-glossy-gold inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold text-[#17131A]"
          >
            <span>Tanggapi Sekarang</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Tutup banner peringatan aspirasi"
            className="wacana-icon-glossy flex h-8 w-8 items-center justify-center rounded-lg border text-[#FFFFFF]/80 hover:text-[#FFFFFF]"
          >
            <X className="wacana-icon-shine h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
