/** The khatmah: the plan by which the whole Qur'an is completed, some pages
 *  in the morning, some in the evening, some with every new tab and window,
 *  each a conscious number the user set, and Azm the strict resolution that
 *  keeps the covenant in front of the user until the day's pages are done
 *  (PRODUCT-SPECS 3.2). The mushaf is the Madani mushaf: 604 pages. */

/** A session of the plan, tied to a part of the day or to new surfaces. */
export type SessionKey = "morning" | "evening" | "newtab";

export const MUSHAF_PAGES = 604;

export type KhatmahPlan = {
  /** Pages per session; 0 means the session carries no pages. */
  pagesPerSession: number;
  morning: boolean;
  evening: boolean;
  newtab: boolean;
  /** Azm: the strict resolution. The plan becomes a covenant shown on the
   *  dashboard, escalated through chip, toast and notification, and put
   *  down only with a typed confirmation. */
  azm: boolean;
};

export type KhatmahLogEntry = {
  /** The Hijri day key the pages were read on ("1448-06-29"). */
  day: string;
  session: SessionKey;
  pages: number;
};

/** The day's scheduled pages: the morning and evening sessions together. */
export function scheduledPagesPerDay(plan: KhatmahPlan): number {
  return (plan.morning ? plan.pagesPerSession : 0) + (plan.evening ? plan.pagesPerSession : 0);
}

/** The pages recorded on a Hijri day. */
export function pagesReadOn(log: readonly KhatmahLogEntry[], day: string): number {
  return log.reduce((sum, entry) => (entry.day === day ? sum + entry.pages : sum), 0);
}

/** How many of the day's scheduled pages remain. */
export function remainingToday(
  plan: KhatmahPlan,
  log: readonly KhatmahLogEntry[],
  day: string,
): number {
  return Math.max(0, scheduledPagesPerDay(plan) - pagesReadOn(log, day));
}

/** The pages that come next in the mushaf from a page, wrapping 604 to 1. */
export function nextPages(fromPage: number, count: number): number[] {
  const first = Math.min(Math.max(1, Math.round(fromPage)), MUSHAF_PAGES);
  const pages: number[] = [];
  for (let i = 0; i < count; i += 1) {
    pages.push(((first - 1 + i) % MUSHAF_PAGES) + 1);
  }
  return pages;
}

/** The whole mushaf's progress from a lifetime log, as pages read through
 *  the current pass and the percentage of a full pass. */
export function overallProgress(log: readonly KhatmahLogEntry[]): {
  pages: number;
  percent: number;
} {
  const pages = log.reduce((sum, entry) => sum + entry.pages, 0);
  const inPass = pages % MUSHAF_PAGES;
  return { pages: inPass, percent: Math.round((inPass / MUSHAF_PAGES) * 1000) / 10 };
}

/** How far the day is through its reading hours, 0 to 1, with morning pages
 *  expected before the middle of the day and evening pages after. */
export function dayFraction(nowMinutes: number): number {
  return Math.min(Math.max(nowMinutes / 1440, 0), 1);
}

/** Azm's escalation for the moment: the chip is always there; the toast
 *  comes past the day's halfway point; the notification when the day is
 *  running out. */
export function azmEscalation(
  remaining: number,
  nowMinutes: number,
): "none" | "chip" | "toast" | "notification" {
  if (remaining <= 0) return "none";
  const fraction = dayFraction(nowMinutes);
  if (fraction >= 0.75) return "notification";
  if (fraction >= 0.4) return "toast";
  return "chip";
}

/** The sessions a plan owes on a fresh day, in the order they are owed. */
export function sessionsForDay(plan: KhatmahPlan): SessionKey[] {
  const sessions: SessionKey[] = [];
  if (plan.morning && plan.pagesPerSession > 0) sessions.push("morning");
  if (plan.evening && plan.pagesPerSession > 0) sessions.push("evening");
  return sessions;
}
