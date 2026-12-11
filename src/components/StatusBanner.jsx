import { AlertTriangle, WifiOff, RefreshCw } from 'lucide-react';
import { formatIsoDateUz } from '../utils/timeUtils';

export function StatusBanner({
  error,
  warning,
  isOfflineCache,
  isStale,
  scheduleDate,
  onRetry,
}) {
  if (!error && !warning && !isOfflineCache && !isStale) return null;

  const isCritical = Boolean(error) || isStale || isOfflineCache;

  return (
    <div
      role="status"
      className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
        isCritical
          ? 'bg-amber-50 border-amber-200 text-amber-950'
          : 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
      }`}
    >
      <div className="flex items-start gap-3">
        {isOfflineCache ? (
          <WifiOff className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        )}
        <div className="text-sm space-y-0.5">
          {error && <p className="font-semibold">{error}</p>}
          {warning && <p className="font-medium">{warning}</p>}
          {(isOfflineCache || isStale) && scheduleDate && (
            <p className="text-xs text-amber-800">
              Oxirgi muvaffaqiyatli yuklangan jadval ko‘rsatilmoqda —{' '}
              <strong>{formatIsoDateUz(scheduleDate)}</strong> (yangi ma’lumot emas).
            </p>
          )}
        </div>
      </div>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 self-start sm:self-center text-xs font-semibold px-3 py-2 rounded-xl bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Qayta urinish
        </button>
      )}
    </div>
  );
}
