import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  title: string;
  description?: string;
  variant?: 'default' | 'error';
}

export function ToastBanner({
  toast,
  onDismiss,
}: {
  toast: ToastMessage | null;
  onDismiss: () => void;
}) {
  if (!toast) return null;
  const isErr = toast.variant === 'error';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-[70] max-w-sm rounded-xl border border-[#D0A64B]/40 bg-[#17131A] p-4 text-[#FFFFFF] shadow-2xl"
    >
      <div className="flex items-start gap-3">
        {isErr ? (
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400 wacana-icon-shine" />
        ) : (
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#D0A64B] wacana-icon-shine" />
        )}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold">{toast.title}</p>
          {toast.description && (
            <p className="mt-1 text-xs text-[#FFFFFF]/80">{toast.description}</p>
          )}
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup notifikasi"
          className="text-[#FFFFFF]/65 hover:text-[#FFFFFF]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
