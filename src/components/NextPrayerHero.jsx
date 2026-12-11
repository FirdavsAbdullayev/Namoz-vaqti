import { Clock, CalendarDays } from 'lucide-react';
import { IslamicPatternOverlay } from './GeometricPattern';
import { formatIsoDateUz } from '../utils/timeUtils';

export function NextPrayerHero({ prayerState, scheduleDate, isStale }) {
  if (!prayerState) return null;

  const { nextPrayer, isTomorrowNext, countdown, progressPercent, currentStatusLabel } =
    prayerState;

  return (
    <section
      aria-label="Keyingi namoz vaqti"
      className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-950 text-white p-6 sm:p-8 shadow-lg shadow-emerald-950/15"
    >
      {/* Subtle Islamic geometric background */}
      <div className="absolute inset-0 text-emerald-300 opacity-[0.07] pointer-events-none">
        <IslamicPatternOverlay />
      </div>

      {/* Soft radial glow */}
      <div
        className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-emerald-400/15 blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        {/* Left: Next prayer info */}
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 backdrop-blur-sm text-xs font-medium text-emerald-100">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>{currentStatusLabel}</span>
          </div>

          <div>
            <p className="text-sm text-emerald-200/90 font-medium">
              {isTomorrowNext ? 'Ertangi keyingi namoz' : 'Keyingi namoz'}
            </p>
            <div className="flex items-baseline gap-3 mt-1 flex-wrap">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                {nextPrayer.label}
              </h2>
              <span className="font-mono text-2xl sm:text-3xl font-semibold text-emerald-300 tabular-nums">
                {nextPrayer.time}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs sm:text-sm text-emerald-100/80">
            <CalendarDays className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>
              Bugungi jadval: {formatIsoDateUz(scheduleDate)}
              {isStale ? ' (keshlangan sana)' : ''}
            </span>
          </div>
        </div>

        {/* Right: Live Countdown */}
        <div className="bg-white/10 border border-white/15 backdrop-blur-md rounded-2xl p-5 sm:min-w-[260px]">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-medium text-emerald-200 mb-2">
            <Clock className="w-3.5 h-3.5 text-emerald-300" />
            <span>Namoz kirishigacha qolgan vaqt</span>
          </div>

          <div
            className="font-mono text-4xl sm:text-5xl font-bold tracking-tight text-white tabular-nums"
            aria-live="off"
          >
            {countdown.text}
          </div>

          {/* Progress bar */}
          <div className="mt-4">
            <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all duration-700 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
