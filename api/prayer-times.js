const PRIMARY_URL =
  'https://namoz-vaqti.uz/index.php?region=namangan-shahri&lang=lotin&period=today&format=json';
const BACKUP_ALADHAN_URL =
  'https://api.aladhan.com/v1/timingsByCity?city=Namangan&country=Uzbekistan&method=3&school=1';

const TIME_KEYS = ['bomdod', 'quyosh', 'peshin', 'asr', 'shom', 'xufton'];

function getTashkentDateString(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tashkent',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function validateTimes(times) {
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

async function fetchPrimaryOfficial() {
  const response = await fetch(PRIMARY_URL, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'NamozVaqtlari-Namangan/1.0',
    },
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new Error(`namoz-vaqti.uz HTTP ${response.status} qaytardi`);
  }

  const data = await response.json();
  const times = data?.today?.times;
  const date = data?.meta?.date || getTashkentDateString();

  if (!validateTimes(times)) {
    throw new Error("namoz-vaqti.uz javobida today.times formati noto'g'ri");
  }

  return {
    ok: true,
    city: 'Namangan shahri',
    timezone: 'Asia/Tashkent',
    date,
    times: {
      bomdod: times.bomdod,
      quyosh: times.quyosh,
      peshin: times.peshin,
      asr: times.asr,
      shom: times.shom,
      xufton: times.xufton,
    },
    source: {
      id: 'official-uz',
      name: "O'zbekiston musulmonlari idorasi rasmiy taqvimi (namoz-vaqti.uz)",
      url: 'https://namoz-vaqti.uz/lotin/namoz-vaqtlari/namangan-shahri',
      referenceUrl: 'https://muslim.uz',
      method: "O'zbekiston musulmonlari idorasi uslubi (Hanafiy mazhabi)",
      isOfficial: true,
    },
    fetchedAt: new Date().toISOString(),
    isCached: false,
    isStale: false,
    isFallback: false,
  };
}

async function fetchBackupAlAdhan() {
  const response = await fetch(BACKUP_ALADHAN_URL, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new Error(`AlAdhan HTTP ${response.status} qaytardi`);
  }

  const json = await response.json();
  const t = json?.data?.timings;
  if (!t) {
    throw new Error("AlAdhan javobida timings topilmadi");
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
    throw new Error("AlAdhan vaqtlari tekshiruvdan o'tmadi");
  }

  return {
    ok: true,
    city: 'Namangan shahri',
    timezone: 'Asia/Tashkent',
    date: getTashkentDateString(),
    times,
    source: {
      id: 'aladhan-backup',
      name: 'AlAdhan API (Zaxira manba — Hanafiy)',
      url: 'https://aladhan.com',
      referenceUrl: 'https://muslim.uz',
      method: 'Hanafiy mazhabi (zaxira hisob)',
      isOfficial: false,
    },
    fetchedAt: new Date().toISOString(),
    isCached: false,
    isStale: false,
    isFallback: true,
    warning:
      "Rasmiy mahalliy taqvim serveriga ulanib bo'lmadi. Zaxira manba (AlAdhan, Hanafiy) vaqtlari ko'rsatilmoqda — mahalliy taqvimdan 1-4 daqiqa farq qilishi mumkin.",
  };
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  try {
    const payload = await fetchPrimaryOfficial();
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');
    return res.status(200).json(payload);
  } catch (primaryErr) {
    console.error('[api/prayer-times] Primary API error:', primaryErr);

    try {
      const backupPayload = await fetchBackupAlAdhan();
      res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=1800');
      return res.status(200).json(backupPayload);
    } catch (backupErr) {
      console.error('[api/prayer-times] Backup API error:', backupErr);
      return res.status(503).json({
        ok: false,
        error: 'API_UNAVAILABLE',
        message:
          "Namoz vaqtlarini serverdan yuklab bo'lmadi. Birozdan so'ng qayta urinib ko'ring.",
        details: primaryErr.message,
      });
    }
  }
}
