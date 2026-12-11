import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, ShieldCheck, AlertCircle, RefreshCw } from 'lucide-react';
import { Header } from './components/Header';
import { NextPrayerHero } from './components/NextPrayerHero';
import { PrayerSchedule } from './components/PrayerSchedule';
import { StatusBanner } from './components/StatusBanner';
import { InstallPwaBanner } from './components/InstallPwaBanner';
import { IslamicPatternOverlay } from './components/GeometricPattern';
import { computePrayerState, getTashkentNow } from './utils/timeUtils';

const STORAGE_KEY = 'namoz_vaqtlari_namangan_cache_v1';

function readLocalCache() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.times && parsed.date) return parsed;
  } catch {
    // Ignore storage errors
  }
  return null;
}

function writeLocalCache(payload) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage errors
  }
}

export default function App() {
  const [tashkentNow, setTashkentNow] = useState(() => getTashkentNow());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [isOfflineCache, setIsOfflineCache] = useState(false);
  const lastFetchedDateRef = useRef(null);

  const fetchPrayerTimes = useCallback(async ({ forceRefresh = false } = {}) => {
    setIsRefreshing(true);
    try {
      const url = forceRefresh ? '/api/prayer-times?refresh=1' : '/api/prayer-times';
      const res = await fetch(url, { cache: 'no-store' });
      const json = await res.json();

      if (!res.ok || !json.ok) {
        const fallbackCandidate = json.lastKnown || readLocalCache();
        if (fallbackCandidate) {
          setData(fallbackCandidate);
          setIsOfflineCache(true);
        }
        setErrorMsg(
          json.message ||
            "Namoz vaqtlarini serverdan yuklab bo'lmadi. Iltimos, qayta urinib ko'ring."
        );
        return;
      }

      setData(json);
      setErrorMsg(null);
      setIsOfflineCache(false);
      lastFetchedDateRef.current = json.date;
      writeLocalCache(json);
    } catch {
      const cached = readLocalCache();
      if (cached) {
        setData(cached);
        setIsOfflineCache(true);
      }
      setErrorMsg(
        "Internet aloqasi uzilgan yoki serverga ulanib bo'lmadi."
      );
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchPrayerTimes();
  }, [fetchPrayerTimes]);

  // Live 1-second clock & automatic midnight date-change refresh in Asia/Tashkent
  useEffect(() => {
    const timer = setInterval(() => {
      const now = getTashkentNow();
      setTashkentNow(now);

      if (
        lastFetchedDateRef.current &&
        now.isoDate !== lastFetchedDateRef.current
      ) {
        lastFetchedDateRef.current = now.isoDate;
        fetchPrayerTimes({ forceRefresh: true });
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [fetchPrayerTimes]);

  // Auto-retry when internet connection comes back
  useEffect(() => {
    const handleOnline = () => {
      fetchPrayerTimes();
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [fetchPrayerTimes]);

  const prayerState = useMemo(() => {
    if (!data?.times) return null;
    return computePrayerState(data.times, tashkentNow);
  }, [data?.times, tashkentNow]);

  const isStaleDate = Boolean(data?.date && data.date !== tashkentNow.isoDate);

  return (
    <div className="min-h-screen bg-[#f6faf8] text-slate-900 flex flex-col relative selection:bg-emerald-200 selection:text-emerald-950">
      {/* Subtle page-wide geometric pattern */}
      <div className="fixed inset-0 text-emerald-900 opacity-[0.025] pointer-events-none">
        <IslamicPatternOverlay />
      </div>

      <div className="relative z-10 flex-1 flex flex-col">
        <Header
          tashkentNow={tashkentNow}
          onRefresh={() => fetchPrayerTimes({ forceRefresh: true })}
          isRefreshing={isRefreshing}
        />

        <main className="w-full max-w-4xl mx-auto px-4 sm:px-6 pb-10 space-y-6 flex-1">
          <InstallPwaBanner />

          <StatusBanner
            error={errorMsg}
            warning={data?.warning}
            isOfflineCache={isOfflineCache}
            isStale={isStaleDate || Boolean(data?.isStale)}
            scheduleDate={data?.date}
            onRetry={() => fetchPrayerTimes({ forceRefresh: true })}
          />

          {loading ? (
            <div className="space-y-6 animate-pulse">
              <div className="h-52 rounded-3xl bg-emerald-900/15" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-24 rounded-2xl bg-emerald-900/10" />
                ))}
              </div>
            </div>
          ) : data?.times && prayerState ? (
            <>
              <NextPrayerHero
                prayerState={prayerState}
                scheduleDate={data.date}
                isStale={isStaleDate || isOfflineCache}
              />

              <PrayerSchedule items={prayerState.items} />
            </>
          ) : (
            <div className="rounded-3xl bg-white border border-rose-200 p-8 text-center space-y-4 shadow-sm">
              <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-slate-900">
                  Ma’lumotlarni yuklab bo‘lmadi
                </h2>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  {errorMsg ||
                    "Namangan shahri namoz vaqtlari serverdan olinmadi. Internet aloqasini tekshiring."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => fetchPrayerTimes({ forceRefresh: true })}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                Qayta urinish
              </button>
            </div>
          )}
        </main>

        {/* Footer: Transparent source attribution */}
        <footer className="w-full max-w-4xl mx-auto px-4 sm:px-6 pb-8 pt-2">
          <div className="rounded-2xl bg-white/80 backdrop-blur-sm border border-emerald-100 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
            <div className="flex items-start sm:items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5 sm:mt-0" />
              <div>
                <span className="font-semibold text-emerald-950">Manba: </span>
                {data?.source?.name ||
                  "O‘zbekiston musulmonlari idorasi rasmiy taqvimi (namoz-vaqti.uz)"}
                <span className="hidden sm:inline"> • </span>
                <span className="block sm:inline text-slate-500">
                  {data?.source?.method || 'Hanafiy mazhabi (Asia/Tashkent, UTC+5)'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <a
                href="https://muslim.uz"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-900 font-medium"
              >
                muslim.uz
                <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href="https://namoz-vaqti.uz/lotin/namoz-vaqtlari/namangan-shahri"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-900 font-medium"
              >
                namoz-vaqti.uz
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
