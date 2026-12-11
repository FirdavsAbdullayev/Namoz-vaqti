import { MapPin, RefreshCw } from 'lucide-react';
import { BrandLogo } from './GeometricPattern';

export function Header({ tashkentNow, onRefresh, isRefreshing }) {
  return (
    <header className="w-full max-w-4xl mx-auto pt-6 pb-4 px-4 sm:px-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white/90 backdrop-blur-md border border-emerald-100 rounded-2xl px-5 py-4 shadow-sm">
        {/* Left: Logo + City */}
        <div className="flex items-center gap-3.5">
          <BrandLogo className="w-11 h-11 shrink-0 shadow-sm" />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-emerald-950">
                Namoz Vaqtlari
              </h1>
              <span className="inline-flex items-center gap-1 text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200/80 px-2.5 py-0.5 rounded-full">
                <MapPin className="w-3 h-3 text-emerald-600" />
                Namangan shahri
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              {tashkentNow.formattedDate}
            </p>
          </div>
        </div>

        {/* Right: Live digital clock + Refresh button */}
        <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-emerald-50">
          <div className="text-left sm:text-right">
            <div className="text-[11px] uppercase tracking-wider font-medium text-emerald-700/80">
              Namangan vaqti (UTC+5)
            </div>
            <div
              className="font-mono text-2xl sm:text-3xl font-semibold tracking-tight text-emerald-950 tabular-nums"
              aria-live="off"
            >
              {tashkentNow.timeString}
            </div>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            title="Ma'lumotlarni yangilash"
            aria-label="Ma'lumotlarni yangilash"
            className="p-2.5 rounded-xl border border-emerald-100 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-800 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw
              className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`}
            />
          </button>
        </div>
      </div>
    </header>
  );
}
