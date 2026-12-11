const TASHKENT_TZ = 'Asia/Tashkent';

const UZ_MONTHS = [
  'yanvar',
  'fevral',
  'mart',
  'aprel',
  'may',
  'iyun',
  'iyul',
  'avgust',
  'sentabr',
  'oktabr',
  'noyabr',
  'dekabr',
];

const UZ_WEEKDAYS = [
  'Yakshanba',
  'Dushanba',
  'Seshanba',
  'Chorshanba',
  'Payshanba',
  'Juma',
  'Shanba',
];

export const PRAYER_ITEMS = [
  { key: 'bomdod', label: 'Bomdod', arabic: 'الفجر', isFard: true, order: 1 },
  { key: 'quyosh', label: 'Quyosh chiqishi', arabic: 'الشروق', isFard: false, order: null },
  { key: 'peshin', label: 'Peshin', arabic: 'الظهر', isFard: true, order: 2 },
  { key: 'asr', label: 'Asr', arabic: 'العصر', isFard: true, order: 3 },
  { key: 'shom', label: 'Shom', arabic: 'المغرب', isFard: true, order: 4 },
  { key: 'xufton', label: 'Xufton', arabic: 'العشاء', isFard: true, order: 5 },
];

/**
 * Returns current date/time components in Asia/Tashkent (UTC+5).
 */
export function getTashkentNow(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TASHKENT_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const map = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = Number(p.value);
  }

  // Handle midnight hour '24' edge case in some locales
  const hour = map.hour === 24 ? 0 : map.hour;
  const isoDate = `${map.year}-${String(map.month).padStart(2, '0')}-${String(map.day).padStart(2, '0')}`;
  const timeString = `${String(hour).padStart(2, '0')}:${String(map.minute).padStart(2, '0')}:${String(map.second).padStart(2, '0')}`;
  const secondsSinceMidnight = hour * 3600 + map.minute * 60 + map.second;

  // Compute weekday accurately in Tashkent
  const utcDate = new Date(Date.UTC(map.year, map.month - 1, map.day));
  const weekdayIndex = utcDate.getUTCDay();

  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour,
    minute: map.minute,
    second: map.second,
    isoDate,
    timeString,
    secondsSinceMidnight,
    weekdayName: UZ_WEEKDAYS[weekdayIndex],
    formattedDate: `${map.year}-yil ${map.day}-${UZ_MONTHS[map.month - 1]}, ${UZ_WEEKDAYS[weekdayIndex]}`,
  };
}

export function formatIsoDateUz(isoDate) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || ''));
  if (!match) return isoDate || '';
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  const weekdayName = UZ_WEEKDAYS[utcDate.getUTCDay()];
  return `${year}-yil ${day}-${UZ_MONTHS[month - 1]}, ${weekdayName}`;
}

function hhmmToSeconds(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 3600 + m * 60;
}

export function formatCountdown(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return {
    hours: String(h).padStart(2, '0'),
    minutes: String(m).padStart(2, '0'),
    seconds: String(s).padStart(2, '0'),
    text: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`,
  };
}

/**
 * Computes current prayer period, next prayer, countdown, and per-item status.
 * Note: "quyosh" (Sunrise) ends Bomdod's time; after Quyosh until Peshin there is no active fard prayer
 * (duha/ishroq window), and the next prayer is Peshin.
 */
export function computePrayerState(times, tashkentNow) {
  if (!times) return null;

  const nowSec = tashkentNow.secondsSinceMidnight;
  const timeline = PRAYER_ITEMS.map((item) => ({
    ...item,
    time: times[item.key],
    seconds: hhmmToSeconds(times[item.key]),
  }));

  // Find next upcoming event (including Quyosh for accurate Bomdod->Quyosh interval,
  // or next fard prayer? Let's show the next fard prayer in the hero, or Quyosh if before sunrise?
  // Requirement: "Keyingi namoz nomi", "Keyingi namoz vaqti", "Namoz kirishigacha qolgan vaqt"
  // So nextPrayer should be one of the 5 prayers (Bomdod, Peshin, Asr, Shom, Xufton)!
  const fardTimeline = timeline.filter((item) => item.isFard);

  let nextPrayer = fardTimeline.find((item) => item.seconds > nowSec);
  let isTomorrowNext = false;

  if (!nextPrayer) {
    // After Xufton -> next prayer is tomorrow's Bomdod
    nextPrayer = fardTimeline[0];
    isTomorrowNext = true;
  }

  const remainingSeconds = isTomorrowNext
    ? 86400 - nowSec + nextPrayer.seconds
    : nextPrayer.seconds - nowSec;

  // Determine current active prayer window
  let currentKey = null;
  if (nowSec >= timeline[0].seconds && nowSec < timeline[1].seconds) {
    currentKey = 'bomdod';
  } else if (nowSec >= timeline[1].seconds && nowSec < timeline[2].seconds) {
    currentKey = 'quyosh_after'; // Sunrise passed, waiting for Peshin
  } else if (nowSec >= timeline[2].seconds && nowSec < timeline[3].seconds) {
    currentKey = 'peshin';
  } else if (nowSec >= timeline[3].seconds && nowSec < timeline[4].seconds) {
    currentKey = 'asr';
  } else if (nowSec >= timeline[4].seconds && nowSec < timeline[5].seconds) {
    currentKey = 'shom';
  } else {
    // Either after Xufton or before Bomdod
    currentKey = 'xufton';
  }

  // Progress bar between previous prayer/event and nextPrayer
  let prevBoundarySec = 0;
  if (isTomorrowNext) {
    prevBoundarySec = timeline[5].seconds; // Xufton
  } else {
    const nextIdx = fardTimeline.findIndex((p) => p.key === nextPrayer.key);
    if (nextIdx === 0) {
      // Before Bomdod (00:00 -> Bomdod)
      prevBoundarySec = timeline[5].seconds - 86400;
    } else if (nextPrayer.key === 'peshin') {
      prevBoundarySec = timeline[0].seconds; // Bomdod -> Peshin
    } else {
      prevBoundarySec = fardTimeline[nextIdx - 1].seconds;
    }
  }

  const totalSpan = Math.max(1, (isTomorrowNext ? nextPrayer.seconds + 86400 : nextPrayer.seconds) - prevBoundarySec);
  const elapsed = Math.max(0, nowSec - prevBoundarySec);
  const progressPercent = Math.min(100, Math.max(0, Math.round((elapsed / totalSpan) * 100)));

  const itemsWithStatus = timeline.map((item) => {
    const isPast = item.seconds <= nowSec;
    const isCurrent = item.key === currentKey;
    const isNext = !isTomorrowNext && item.key === nextPrayer.key;
    return {
      ...item,
      isPast,
      isCurrent,
      isNext,
    };
  });

  const currentLabelMap = {
    bomdod: 'Bomdod vaqti',
    quyosh_after: 'Quyosh chiqqan (Peshin kutilmoqda)',
    peshin: 'Peshin vaqti',
    asr: 'Asr vaqti',
    shom: 'Shom vaqti',
    xufton: 'Xufton vaqti',
  };

  return {
    nextPrayer,
    isTomorrowNext,
    remainingSeconds,
    countdown: formatCountdown(remainingSeconds),
    progressPercent,
    currentKey,
    currentStatusLabel: currentLabelMap[currentKey] || '',
    items: itemsWithStatus,
  };
}
