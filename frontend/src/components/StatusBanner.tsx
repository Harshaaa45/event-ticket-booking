import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export interface BannerNotice {
  type: 'success' | 'error';
  message: string;
}

interface StatusBannerProps {
  notice: BannerNotice | null;
  onDismiss: () => void;
}

export function StatusBanner({ notice, onDismiss }: StatusBannerProps) {
  if (!notice) return null;

  const isError = notice.type === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      className={`mb-6 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-xs ${
        isError
          ? 'border-red-200 bg-red-50 text-red-800'
          : 'border-emerald-200 bg-emerald-50 text-emerald-800'
      }`}
    >
      <div className="flex items-center gap-2.5">
        {isError ? (
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <span>{notice.message}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss message"
        className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-lg hover:bg-black/5"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
