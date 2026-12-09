/** The Hijri month's grid, walked from the platform's own Umm al-Qura
 *  reckoning. The month's start is found by stepping day by day until the
 *  reckoning says day one, and its length by stepping until the next month
 *  begins — the reckoning is the authority, never an arithmetic guess. */

import { hijriOf } from "$shared/islamic";

export type CalendarCell = {
  /** "1448-06-12", the day's key. */
  key: string;
  hijriDay: number;
  gregorianLabel: string;
  isToday: boolean;
  /** The 13th, 14th and 15th of the month, the white days. */
  whiteDay: boolean;
};

const DAY_MS = 86400000;
const MAX_WALK = 70;

/** The grid of a Hijri month: the cells in order, each carrying its day of
 *  the reckoning and its Gregorian date, with today and the white days
 *  marked. Returns null when the walk cannot find the month, which cannot
 *  happen for a reckoning the platform supports. */
export function hijriMonthGrid(
  year: number,
  month: number,
  now: Date | null,
): CalendarCell[] | null {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) return null;
  const anchor = now ?? new Date();
  // Walk back from the anchor at most seventy days: no two consecutive
  // Hijri months together exceed that, so the month's first day is found.
  let cursor = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate());
  let found: Date | null = null;
  for (let step = 0; step < MAX_WALK; step += 1) {
    const parts = hijriOf(cursor);
    if (parts.year === year && parts.month === month && parts.day === 1) {
      found = cursor;
      break;
    }
    cursor = new Date(cursor.getTime() - DAY_MS);
  }
  if (found === null) return null;
  const todayHijri = now === null ? null : hijriOf(now);
  const cells: CalendarCell[] = [];
  let day = found;
  for (let step = 0; step < 31; step += 1) {
    const parts = hijriOf(day);
    if (parts.year === year && parts.month === month) {
      cells.push({
        key: `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`,
        hijriDay: parts.day,
        gregorianLabel: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(
          day,
        ),
        isToday:
          todayHijri !== null &&
          todayHijri.day === parts.day &&
          todayHijri.year === parts.year &&
          todayHijri.month === parts.month,
        whiteDay: parts.day >= 13 && parts.day <= 15,
      });
      day = new Date(day.getTime() + DAY_MS);
    } else {
      break;
    }
  }
  return cells.length > 0 ? cells : null;
}
