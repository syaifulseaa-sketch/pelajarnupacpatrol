import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts';

interface OfflineIndicatorProps {
  hasCachedBundle?: boolean;
}

export function OfflineIndicator({ hasCachedBundle = false }: OfflineIndicatorProps) {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 flex max-w-[calc(100vw-5.5rem)] sm:max-w-md items-center gap-2.5 rounded-xl border border-[#D0A64B]/45 bg-[#17131A]/95 px-3.5 py-2.5 text-xs font-medium text-[#FFFFFF] shadow-xl backdrop-blur-sm"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-[#D0A64B] wacana-icon-shine" />
      <span>
        {hasCachedBundle
          ? 'Mode Offline — Menampilkan artikel & arsip yang sudah dimuat.'
          : 'Koneksi terputus — Beberapa fitur memerlukan jaringan internet.'}
      </span>
    </div>
  );
}
