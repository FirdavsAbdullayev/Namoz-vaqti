import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = path.join(__dirname, 'cache');
const CACHE_FILE = path.join(CACHE_DIR, 'namangan-times.json');

const PRIMARY_URL =
  'https://namoz-vaqti.uz/?format=json&region=namangan-shahri&period=month';
const BACKUP_ALADHAN_URL =
  'https://api.aladhan.com/v1/timingsByCity?city=Namangan&country=Uzbekistan&method=3&school=1';

const TIME_KEYS = ['bomdod', 'quyosh', 'peshin', 'asr', 'shom', 'xufton'];
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // Refresh live official data every 6 hours

let memoryCache = null;

/**
 * Returns today's date in YYYY-MM-DD format in Asia/Tashkent (UTC+5).
 */
export function getTashkentDateString(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tashkent',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

/**
 * Converts DD.MM.YYYY to YYYY-MM-DD.
 */
function parseDotDateToIso(dotDate) {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(String(dotDate || '').trim());
  if (!match) return null;
  return `${match[3]}-${match[2]}-${match[1]}`;
}

function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/**
 * Validates that all 6 prayer times exist, match HH:MM, and are strictly chronological.
 */
export function validateTimes(times) {
  if (!times || typeof times !== 'object') return false;
  let prev = -1;
  for (const key of TIME_KEYS) {
    const val = times[key];
    if (typeof val !== 'string' || !/^\d{2}:\d{2}$/.test(val)) {
      return false;
    }
    const mins = toMinutes(val);
    if (Number.isNaN(mins) || mins <= prev) {
      return false;
    }
    prev = mins;
  }
  return true;
}

async function readDiskCache() {
  if (memoryCache) return memoryCache;
  try {
    const raw = await fs.readFile(CACHE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.days) {
      memoryCache = parsed;
      return parsed;
    }
  } catch {
    // Cache file may not exist yet
  }
  return null;
}

async function writeDiskCache(cacheObj) {
  memoryCache = cacheObj;
  try {
    await fs.mkdir(CACHE_DIR, { recursive: true });
    await fs.writeFile(CACHE_FILE, JSON.stringify(cacheObj, null, 2), 'utf8');
  } catch (err) {
    console.error('Kesh faylini yozishda xatolik:', err.message);
  }
}

/**
 * Fetches official Namangan shahri prayer times from namoz-vaqti.uz
 * (based on O'zbekiston musulmonlari idorasi / Din ishlari bo'yicha qo'mita).
 */
async function fetchPrimaryOfficial() {
  const response = await fetch(PRIMARY_URL, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'NamozVaqtlari-Namangan/1.0',
    },
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new Error(`Asosiy manba HTTP ${response.status} qaytardi`);
  }

  const data = await response.json();
  const todayDate = data?.meta?.date;
  const todayTimes = data?.today?.times;

  if (!todayDate || !validateTimes(todayTimes)) {
    throw new Error("Asosiy manbadan olingan ma'lumot formati noto'g'ri");
  }

  const days = {
    [todayDate]: todayTimes,
  };

  if (Array.isArray(data.period_table)) {
    for (const row of data.period_table) {
      const iso = parseDotDateToIso(row?.date);
      if (iso && validateTimes(row?.times)) {
        days[iso] = row.times;
      }
    }
  }

  return {
    fetchedAt: new Date().toISOString(),
    source: {
      id: 'official-uz',
      name: "O'zbekiston musulmonlari idorasi rasmiy taqvimi (namoz-vaqti.uz)",
      url: 'https://namoz-vaqti.uz/lotin/namoz-vaqtlari/namangan-shahri',
      referenceUrl: 'https://muslim.uz',
      method: "O'zbekiston musulmonlari idorasi uslubi (Hanafiy mazhabi)",
      isOfficial: true,
    },
    days,
  };
}

/**
 * Backup source: AlAdhan API (Hanafi school=1) — used only if official source and cache fail.
 */
async function fetchBackupAlAdhan(targetDate) {
  const response = await fetch(BACKUP_ALADHAN_URL, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new Error(`Zaxira manba HTTP ${response.status} qaytardi`);
  }

  const json = await response.json();
  const t = json?.data?.timings;
  if (!t) {
    throw new Error("Zaxira manba ma'lumot qaytarmadi");
  }

  const clean = (val) => String(val || '').slice(0, 5);
  const times = {
    bomdod: clean(t.Fajr),
    quyosh: clean(t.Sunrise),
    peshin: clean(t.Dhuhr),
    asr: clean(t.Asr),
    shom: clean(t.Maghrib),
    xufton: clean(t.Isha),
  };

  if (!validateTimes(times)) {
    throw new Error("Zaxira manba vaqtlari tekshiruvdan o'tmadi");
  }

  return {
    date: targetDate,
    times,
    fetchedAt: new Date().toISOString(),
    source: {
      id: 'aladhan-backup',
      name: 'AlAdhan API (Zaxira manba — Hanafiy)',
      url: 'https://aladhan.com',
      referenceUrl: 'https://muslim.uz',
      method: 'Hanafiy mazhabi (zaxira hisob)',
      isOfficial: false,
    },
  };
}

/**
 * Returns today's prayer times for Namangan shahri with caching and error handling.
 */
export async function getNamanganPrayerTimes({ forceRefresh = false } = {}) {
  const today = getTashkentDateString();
  const existingCache = await readDiskCache();

  const cacheAgeMs = existingCache?.fetchedAt
    ? Date.now() - new Date(existingCache.fetchedAt).getTime()
    : Infinity;

  const hasTodayInCache = Boolean(existingCache?.days?.[today]);
  const isCacheFresh = hasTodayInCache && cacheAgeMs < CACHE_TTL_MS && !forceRefresh;

  if (isCacheFresh) {
    return {
      ok: true,
      city: 'Namangan shahri',
      timezone: 'Asia/Tashkent',
      date: today,
      times: existingCache.days[today],
      source: existingCache.source,
      fetchedAt: existingCache.fetchedAt,
      isCached: true,
      isStale: false,
      isFallback: false,
    };
  }

  // 1. Try primary official source
  try {
    const fresh = await fetchPrimaryOfficial();
    const mergedDays = {
      ...(existingCache?.days || {}),
      ...fresh.days,
    };
    const nextCache = {
      fetchedAt: fresh.fetchedAt,
      source: fresh.source,
      days: mergedDays,
    };
    await writeDiskCache(nextCache);

    if (nextCache.days[today]) {
      return {
        ok: true,
        city: 'Namangan shahri',
        timezone: 'Asia/Tashkent',
        date: today,
        times: nextCache.days[today],
        source: nextCache.source,
        fetchedAt: nextCache.fetchedAt,
        isCached: false,
        isStale: false,
        isFallback: false,
      };
    }
  } catch (primaryErr) {
    console.warn('Asosiy API xatosi:', primaryErr.message);

    // 2. If today exists in our previously fetched official monthly calendar, serve it transparently
    if (hasTodayInCache) {
      return {
        ok: true,
        city: 'Namangan shahri',
        timezone: 'Asia/Tashkent',
        date: today,
        times: existingCache.days[today],
        source: existingCache.source,
        fetchedAt: existingCache.fetchedAt,
        isCached: true,
        isStale: false,
        isFallback: false,
        warning:
          "Server bilan vaqtinchalik uzilish: avval yuklangan rasmiy oylik taqvimdan ko'rsatilmoqda.",
      };
    }

    // 3. Try backup AlAdhan API (Hanafi)
    try {
      const backup = await fetchBackupAlAdhan(today);
      return {
        ok: true,
        city: 'Namangan shahri',
        timezone: 'Asia/Tashkent',
        date: today,
        times: backup.times,
        source: backup.source,
        fetchedAt: backup.fetchedAt,
        isCached: false,
        isStale: false,
        isFallback: true,
        warning:
          "Rasmiy mahalliy taqvim serveriga ulanib bo'lmadi. Zaxira manba (AlAdhan, Hanafiy) vaqtlari ko'rsatilmoqda — mahalliy taqvimdan 1-4 daqiqa farq qilishi mumkin.",
      };
    } catch (backupErr) {
      console.error('Zaxira API ham ishlamadi:', backupErr.message);

      // 4. Return last known cached day if any exists, marked clearly as stale error
      const cachedDates = Object.keys(existingCache?.days || {}).sort();
      const lastDate = cachedDates[cachedDates.length - 1];

      return {
        ok: false,
        error: 'API_UNAVAILABLE',
        message:
          "Namoz vaqtlarini serverdan yuklab bo'lmadi. Internet aloqasini tekshiring yoki birozdan so'ng qayta urinib ko'ring.",
        lastKnown: lastDate
          ? {
              city: 'Namangan shahri',
              timezone: 'Asia/Tashkent',
              date: lastDate,
              times: existingCache.days[lastDate],
              source: existingCache.source,
              fetchedAt: existingCache.fetchedAt,
              isCached: true,
              isStale: true,
            }
          : null,
      };
    }
  }

  return {
    ok: false,
    error: 'DATA_NOT_FOUND',
    message: `${today} sanasi uchun Namangan shahri namoz vaqtlari topilmadi.`,
    lastKnown: null,
  };
}
