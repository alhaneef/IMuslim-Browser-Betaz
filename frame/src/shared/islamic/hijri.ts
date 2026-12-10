/** The Hijri day, first among the days of the product: every date the user
 *  sees leads with the Islamic month, and the Gregorian date follows it
 *  (Core Working Protocol 5.4). The reckoning is Umm al-Qura, straight from
 *  the platform's own calendar, so the browser never claims sighting
 *  authority; a local day adjustment belongs to the settings slice. */

export type HijriMonthNames = { en: string; ar: string };

/** The twelve months, Muharram first, transliterated as the adhkar
 *  literature writes them, with the Arabic alongside. */
export const HIJRI_MONTHS: readonly HijriMonthNames[] = [
  { en: "Muḥarram", ar: "مُحَرَّم" },
  { en: "Ṣafar", ar: "صَفَر" },
  { en: "Rabīʿ al-awwal", ar: "رَبيع الأوّل" },
  { en: "Rabīʿ al-thānī", ar: "رَبيع الثاني" },
  { en: "Jumādá al-ūlá", ar: "جُمادى الأولى" },
  { en: "Jumādá al-ākhirah", ar: "جُمادى الآخرة" },
  { en: "Rajab", ar: "رَجَب" },
  { en: "Shaʿbān", ar: "شَعبان" },
  { en: "Ramaḍān", ar: "رَمَضان" },
  { en: "Shawwāl", ar: "شَوّال" },
  { en: "Dhuʾl-Qaʿdah", ar: "ذو القعدة" },
  { en: "Dhuʾl-Ḥijjah", ar: "ذو الحجة" },
];

export type HijriDate = {
  year: number;
  /** 1 to 12, Muharram first. */
  month: number;
  day: number;
  monthEn: string;
  monthAr: string;
  weekdayEn: string;
};

type NumericParts = { year: number; month: number; day: number };

/** The calendar parts of a moment, in the user's own day (local time), read
 *  from the platform's Umm al-Qura reckoning. */
function umalquraParts(date: Date): NumericParts {
  const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
  }).formatToParts(date);
  const picked: Partial<NumericParts> = {};
  for (const part of parts) {
    if (part.type === "year") picked.year = Number(part.value);
    if (part.type === "month") picked.month = Number(part.value);
    if (part.type === "day") picked.day = Number(part.value);
  }
  if (!picked.year || !picked.month || !picked.day) {
    throw new RangeError("the platform returned no Hijri calendar parts");
  }
  return picked as NumericParts;
}

/** The Hijri day of a moment, in the moment's own local day. */
export function hijriOf(date: Date): HijriDate {
  const parts = umalquraParts(date);
  const names = HIJRI_MONTHS[parts.month - 1] ?? { en: "Muḥarram", ar: "مُحَرَّم" };
  const weekdayEn = new Intl.DateTimeFormat("en-GB", { weekday: "long" }).format(date);
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    monthEn: names.en,
    monthAr: names.ar,
    weekdayEn,
  };
}

/** A stable key for one Hijri day, "1448-06-29", for logs and seeds. */
export function hijriDayKey(date: Date): string {
  const h = hijriOf(date);
  return `${h.year}-${String(h.month).padStart(2, "0")}-${String(h.day).padStart(2, "0")}`;
}

/** The date line as the product shows it: Hijri first, Gregorian second,
 *  for example "29 Jumādá al-ākhirah 1448 AH · Wednesday, 09 December 2026". */
export function formatHijriFirst(date: Date): string {
  const h = hijriOf(date);
  const gregorian = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
  return `${h.day} ${h.monthEn} ${h.year} AH · ${gregorian}`;
}

/** The Hijri day alone, compact: "29 Jumādá al-ākhirah 1448 AH". For the
 *  places where the full date line would crowd what it sits beside. */
export function formatHijriShort(date: Date): string {
  const h = hijriOf(date);
  return `${h.day} ${h.monthEn} ${h.year} AH`;
}
