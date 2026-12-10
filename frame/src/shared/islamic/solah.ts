/** The solah arithmetic the whole frame agrees on: when a prayer's lock
 *  stands, when a reminder is due, and which moment — the adhan or the
 *  person's own Iqomah — each of them follows. The rules live here rather
 *  than in a view so the navigation gate in the domain tier and the
 *  dashboard's scheduler read exactly the same numbers, and so the tests can
 *  pin them without a page around them (PRODUCT-SPECS 3.5). */

import type { PrayerConvention, PrayerTimes } from "./praytimes";

/** The prayers that carry a solah. Sunrise is a time, never a solah: it has
 *  no Iqomah, no lock and no reminder. */
export type SolahPrayer = "fajr" | "dhuhr" | "asr" | "maghrib" | "isha";

/** The prayers in the order the day meets them. */
export const SOLAH_PRAYERS: readonly SolahPrayer[] = ["fajr", "dhuhr", "asr", "maghrib", "isha"];

export type SolahConfig = {
  latitude: number | null;
  longitude: number | null;
  convention: PrayerConvention;
  asr: "standard" | "hanafi";
  /** Iqomah offsets in minutes after the adhan, per prayer; Jum'ah is
   *  entered by the person, not computed here. */
  iqomah: Partial<Record<SolahPrayer, number>>;
  /** Azm-grade strictness: only the confirmation lifts the lock, a snooze
   *  never does. */
  strict: boolean;
  /** The Shariah's own concession: a traveller or an ill person is exempt,
   *  and the lock never stands for them. */
  exempt: boolean;
  /** Which of the two moments puts the lock up. */
  lock: { at: "adhan" | "iqomah" };
  /** The reminders: on or off, at the adhan or at the Iqomah, and each
   *  prayer kept or quieted on its own. */
  reminders: {
    enabled: boolean;
    at: "adhan" | "iqomah";
    per: Partial<Record<SolahPrayer, boolean>>;
  };
};

export const SOLAH_DEFAULT: SolahConfig = {
  latitude: null,
  longitude: null,
  convention: "MWL",
  asr: "standard",
  iqomah: { fajr: 25, dhuhr: 15, asr: 15, maghrib: 10, isha: 15 },
  strict: false,
  exempt: false,
  lock: { at: "iqomah" },
  reminders: { enabled: false, at: "adhan", per: {} },
};

/** Minutes a lock window stays standing past its own moment. */
export const LOCK_GRACE = 20;

/** The prayer whose moment has come, with the user's own Iqomah beside the
 *  adhan. */
export type NextSolah = {
  name: SolahPrayer;
  adhan: number;
  iqomah: number | null;
};

/** The minute a prayer's lock stands at: the adhan itself, or the person's
 *  Iqomah — null when that Iqomah was never set. An unset `lock` reads as
 *  the Iqomah, the prayer's own beginning. */
export function lockMinute(
  times: PrayerTimes,
  name: SolahPrayer,
  config: SolahConfig,
): number | null {
  if (config.lock?.at === "adhan") return times[name];
  const offset = config.iqomah?.[name];
  return typeof offset === "number" ? (times[name] + offset) % 1440 : null;
}

/** Whether a prayer's moment has arrived and the lock should stand. Each
 *  prayer's own window is checked, not "the coming prayer's": at the exact
 *  minute of the Iqomah the coming prayer is already the one after it. A
 *  window that crosses midnight is met in both of its days, and the exempt
 *  traveller or ill person is never locked in. */
export function lockDue(
  times: PrayerTimes,
  minutesNow: number,
  config: SolahConfig,
): NextSolah | null {
  if (config.exempt) return null;
  for (const name of SOLAH_PRAYERS) {
    const at = lockMinute(times, name, config);
    if (at === null) continue;
    const inWindow =
      (minutesNow >= at && minutesNow < at + LOCK_GRACE) ||
      (minutesNow + 1440 >= at && minutesNow + 1440 < at + LOCK_GRACE);
    if (inWindow) {
      const offset = config.iqomah?.[name];
      return {
        name,
        adhan: times[name],
        iqomah: typeof offset === "number" ? (times[name] + offset) % 1440 : null,
      };
    }
  }
  return null;
}

/** The minute a prayer's reminder speaks at, from the choice the person
 *  made: the adhan's own minute, or the Iqomah's — null when that Iqomah
 *  was never set. */
export function reminderMinute(
  times: PrayerTimes,
  name: SolahPrayer,
  config: SolahConfig,
): number | null {
  if (config.reminders?.at === "iqomah") {
    const offset = config.iqomah?.[name];
    return typeof offset === "number" ? (times[name] + offset) % 1440 : null;
  }
  return times[name];
}

/** The prayer a reminder is due for right now, or null when none is. A
 *  prayer speaks once a day: `fired` keeps the `day:name` marks, so the same
 *  minute met again at the next tick answers nothing. A prayer turned off,
 *  a disabled engine and a sunrise are never due. */
export function reminderDue(
  times: PrayerTimes,
  minutesNow: number,
  config: SolahConfig,
  fired: ReadonlySet<string>,
  day: string,
): SolahPrayer | null {
  if (!config.reminders?.enabled) return null;
  for (const name of SOLAH_PRAYERS) {
    if (config.reminders.per?.[name] === false) continue;
    if (minutesNow !== reminderMinute(times, name, config)) continue;
    if (fired.has(`${day}:${name}`)) continue;
    return name;
  }
  return null;
}
