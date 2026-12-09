/** The Islamic day's durable state: the khatmah plan and its log, the solah
 *  place and its Iqomah, the adhkar reminders. Everything lives in the
 *  native-backed preferences store, so the covenant a Muslim makes in the
 *  morning survives the session, and nothing here is authority the frame
 *  invents. The arithmetic helpers are pure and shared with the tests. */

import { preferences } from "$domain/preferences";
import {
  azmEscalation,
  hijriDayKey,
  hijriOf,
  nextPrayer,
  prayerTimes,
  remainingToday,
  type KhatmahLogEntry,
  type KhatmahPlan,
  type PrayerConvention,
  type PrayerTimes,
  seededDraw,
  ayahOfDay,
  hadithOfDay,
  adhkarOfMoment,
  type AyahRef,
  type HadithRef,
  type AdhkarRef,
  type AdhkarText,
  type HadithText,
  type QuranText,
} from "$shared/islamic";

export const KHATMAH_DEFAULT: KhatmahPlan = {
  pagesPerSession: 4,
  morning: true,
  evening: true,
  newtab: false,
  azm: true,
};

export type SolahConfig = {
  latitude: number | null;
  longitude: number | null;
  convention: PrayerConvention;
  asr: "standard" | "hanafi";
  /** Iqomah offsets in minutes after the adhan, per prayer; Jum'ah is
   *  entered by the person, not computed here. */
  iqomah: Partial<Record<"fajr" | "dhuhr" | "asr" | "maghrib" | "isha", number>>;
  /** Azm-grade strictness: the lock asks for a conscious confirmation. */
  strict: boolean;
};

export const SOLAH_DEFAULT: SolahConfig = {
  latitude: null,
  longitude: null,
  convention: "MWL",
  asr: "standard",
  iqomah: { fajr: 25, dhuhr: 15, asr: 15, maghrib: 10, isha: 15 },
  strict: false,
};

export type ReminderConfig = {
  minutes: number;
  /** Quiet hours in minutes-of-day; null means no quiet window. */
  quietFrom: number | null;
  quietTo: number | null;
  presentation: "toast" | "modal" | "both";
};

export const REMINDER_DEFAULT: ReminderConfig = {
  minutes: 45,
  quietFrom: null,
  quietTo: null,
  presentation: "toast",
};

function readJson<T>(
  key: "islamic.khatmah" | "islamic.khatmah-log" | "islamic.solah" | "islamic.adhkar-reminders",
  fallback: T,
): T {
  try {
    const raw = preferences.value(key);
    if (!raw) return fallback;
    return { ...fallback, ...(JSON.parse(raw) as object) } as T;
  } catch {
    return fallback;
  }
}

export function khatmahPlan(): KhatmahPlan {
  return readJson("islamic.khatmah", KHATMAH_DEFAULT);
}

export function khatmahLog(): KhatmahLogEntry[] {
  try {
    const raw = preferences.value("islamic.khatmah-log");
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? (parsed as KhatmahLogEntry[]) : [];
  } catch {
    return [];
  }
}

export async function setKhatmahPlan(plan: KhatmahPlan): Promise<void> {
  await preferences.set("islamic.khatmah", JSON.stringify(plan));
}

export async function recordKhatmahSession(
  session: KhatmahLogEntry["session"],
  pages: number,
  dayKey: string,
): Promise<KhatmahLogEntry[]> {
  const log = khatmahLog().filter((entry) => !(entry.day === dayKey && entry.session === session));
  log.push({ day: dayKey, session, pages });
  // The log stays bounded: two sessions a day for a year is a few hundred
  // lines; older days fall off the front.
  const bounded = log.slice(-400);
  await preferences.set("islamic.khatmah-log", JSON.stringify(bounded));
  return bounded;
}

export function solahConfig(): SolahConfig {
  return readJson("islamic.solah", SOLAH_DEFAULT);
}

export async function setSolahConfig(config: SolahConfig): Promise<void> {
  await preferences.set("islamic.solah", JSON.stringify(config));
}

export function reminderConfig(): ReminderConfig {
  return readJson("islamic.adhkar-reminders", REMINDER_DEFAULT);
}

export async function setReminderConfig(config: ReminderConfig): Promise<void> {
  await preferences.set("islamic.adhkar-reminders", JSON.stringify(config));
}

/** Today's prayer times, or null while no place is set: the product never
 *  guesses where its user is. */
export function todayTimes(now: Date, config: SolahConfig): PrayerTimes | null {
  if (config.latitude === null || config.longitude === null) return null;
  return prayerTimes(
    now,
    { latitude: config.latitude, longitude: config.longitude },
    config.convention,
    {
      asr: config.asr,
    },
  );
}

export type NextSolah = {
  name: "fajr" | "dhuhr" | "asr" | "maghrib" | "isha";
  adhan: number;
  iqomah: number | null;
};

/** The prayer coming next, with the user's own Iqomah beside the adhan. */
export function nextSolah(
  times: PrayerTimes,
  minutesNow: number,
  config: SolahConfig,
): NextSolah | null {
  const next = nextPrayer(times, minutesNow);
  if (!next || next.name === "sunrise") return null;
  const name = next.name;
  const offset = config.iqomah[name];
  return {
    name,
    adhan: next.at,
    iqomah: typeof offset === "number" ? (next.at + offset) % 1440 : null,
  };
}

/** Whether a prayer's Iqomah has arrived and the lock should stand. Each
 *  prayer's own window is checked, not "the coming prayer's": at the exact
 *  minute of the Iqomah the coming prayer is already the one after it. A
 *  window that crosses midnight is met in both of its days. */
export function lockDue(
  times: PrayerTimes,
  minutesNow: number,
  config: SolahConfig,
): NextSolah | null {
  const grace = 20;
  const order = ["fajr", "dhuhr", "asr", "maghrib", "isha"] as const;
  for (const name of order) {
    const offset = config.iqomah[name];
    if (typeof offset !== "number") continue;
    const iqomah = (times[name] + offset) % 1440;
    const inWindow =
      (minutesNow >= iqomah && minutesNow < iqomah + grace) ||
      (minutesNow + 1440 >= iqomah && minutesNow + 1440 < iqomah + grace);
    if (inWindow) {
      return { name, adhan: times[name], iqomah };
    }
  }
  return null;
}

export function inQuietHours(minutesNow: number, config: ReminderConfig): boolean {
  if (config.quietFrom === null || config.quietTo === null) return false;
  if (config.quietFrom <= config.quietTo) {
    return minutesNow >= config.quietFrom && minutesNow < config.quietTo;
  }
  // A window over midnight, such as 22:00 to 06:00.
  return minutesNow >= config.quietFrom || minutesNow < config.quietTo;
}

/** The Azm escalation for the moment, from the plan and the day's log. */
export function azmLevel(
  plan: KhatmahPlan,
  log: KhatmahLogEntry[],
  dayKey: string,
  nowMinutes: number,
) {
  return azmEscalation(remainingToday(plan, log, dayKey), nowMinutes);
}

/** The day's companions, drawn deterministically per Hijri day. */
export function companionsOf(
  now: Date,
  corpora: { quran: QuranText; hadith: HadithText; adhkar: AdhkarText },
): { hijri: ReturnType<typeof hijriOf>; ayah: AyahRef; hadith: HadithRef; adhkar: AdhkarRef } {
  const hijri = hijriOf(now);
  return {
    hijri,
    ayah: ayahOfDay(corpora.quran, hijri),
    hadith: hadithOfDay(corpora.hadith, hijri),
    adhkar: adhkarOfMoment(corpora.adhkar, seededDraw(hijri.day * 31 + hijri.month)),
  };
}

export function todayKey(now: Date): string {
  return hijriDayKey(now);
}

export function remainingKhatmahToday(
  plan: KhatmahPlan,
  log: KhatmahLogEntry[],
  now: Date,
): number {
  return remainingToday(plan, log, todayKey(now));
}
