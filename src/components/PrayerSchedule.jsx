import { CheckCircle2, Sun, Sparkles } from 'lucide-react';

export function PrayerSchedule({ items }) {
  if (!items || items.length === 0) return null;

  return (
    <section aria-label="Kunlik namoz jadvali" className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <h3 className="text-base sm:text-lg font-bold text-emerald-950">
          Bugungi namoz vaqtlari
        </h3>
        <span className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-full">
          5 vaqt + Quyosh chiqishi
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {items.map((item) => {
          const isSunrise = !item.isFard;

          let cardClass =
            'bg-white border-emerald-100 text-slate-800 hover:border-emerald-200';
          let badge = null;

          if (item.isCurrent) {
            cardClass =
              'bg-emerald-50/90 border-emerald-500 ring-2 ring-emerald-500/20 text-emerald-950 shadow-md shadow-emerald-900/5';
            badge = (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-emerald-600 text-white px-2.5 py-0.5 rounded-full">
                <Sparkles className="w-3 h-3" />
                Hozirgi vaqt
              </span>
            );
          } else if (item.isNext) {
            cardClass =
              'bg-white border-emerald-300 ring-1 ring-emerald-300/60 text-emerald-950 shadow-sm';
            badge = (
              <span className="inline-flex items-center text-[11px] font-semibold bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full">
                Keyingi namoz
              </span>
            );
          } else if (item.isPast) {
            cardClass =
              'bg-slate-50/80 border-slate-200/80 text-slate-500';
            badge = (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                O‘tgan
              </span>
            );
          } else if (isSunrise) {
            cardClass =
              'bg-amber-50/40 border-amber-200/70 text-slate-700';
          }

          return (
            <article
              key={item.key}
              className={`relative rounded-2xl border p-4 sm:p-5 transition-all duration-200 flex items-center justify-between gap-4 ${cardClass}`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {isSunrise ? (
                    <Sun
                      className={`w-4 h-4 ${
                        item.isPast ? 'text-slate-400' : 'text-amber-500'
                      }`}
                    />
                  ) : (
                    <span
                      className={`w-6 h-6 rounded-lg text-xs font-bold flex items-center justify-center ${
                        item.isCurrent
                          ? 'bg-emerald-600 text-white'
                          : item.isNext
                          ? 'bg-emerald-100 text-emerald-800'
                          : item.isPast
                          ? 'bg-slate-200/80 text-slate-500'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {item.order}
                    </span>
                  )}

                  <h4
                    className={`text-base sm:text-lg font-bold ${
                      item.isPast && !item.isCurrent
                        ? 'text-slate-500'
                        : 'text-emerald-950'
                    }`}
                  >
                    {item.label}
                  </h4>
                </div>

                <div className="flex items-center gap-2 min-h-[22px]">
                  {badge}
                  {isSunrise && !badge && (
                    <span className="text-[11px] font-medium text-amber-700/80">
                      Bomdod vaqti tugashi
                    </span>
                  )}
                </div>
              </div>

              <div className="text-right">
                <div
                  className={`font-mono text-2xl sm:text-3xl font-bold tabular-nums tracking-tight ${
                    item.isCurrent
                      ? 'text-emerald-700'
                      : item.isNext
                      ? 'text-emerald-900'
                      : item.isPast
                      ? 'text-slate-400'
                      : 'text-emerald-950'
                  }`}
                >
                  {item.time}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
