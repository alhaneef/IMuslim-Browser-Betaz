/** The solah reminders: a scheduler the showing page keeps, which fires at
 *  the day's computed prayer times — at the adhan or at the person's own
 *  Iqomah, as the settings choose, and per prayer on its own. Every tick
 *  reads the settings and the day's times fresh, a prayer speaks once a
 *  day, and a reminder the browser cannot deliver as a notification still
 *  stands in the page as a notice. Deen off, or a private window, keeps
 *  none of this (PRODUCT-SPECS 3.5). */

import * as m from "$shared/i18n/messages";
import { hijriDayKey, type PrayerTimes } from "$shared/islamic";
import { raiseNotification } from "$shared/islamic/notify.svelte";
import { reminderDue, reminderMinute, type SolahPrayer } from "$shared/islamic/solah";
import { everyWhileVisible } from "$shared/lib/visible-interval";
import { SvelteDate, SvelteSet } from "svelte/reactivity";
import { solahConfig, todayTimes } from "./islamic-state.svelte";

/** Ticking twice a minute, so a throttled hidden page cannot step over a
 *  prayer's own minute unnoticed. */
const TICK_MS = 20_000;
/** A page notice does not stand forever. */
const NOTICE_MS = 8 * 60 * 1000;

/** The solah a reminder announced just now, shown in the page until it is
 *  dismissed or it puts itself away. */
let announced = $state.raw<{ name: SolahPrayer } | null>(null);

export function announcedSolah(): { name: SolahPrayer } | null {
  return announced;
}

export function clearAnnouncedSolah(): void {
  announced = null;
}

let noticeTimer: ReturnType<typeof setTimeout> | undefined;

function announce(
  name: SolahPrayer,
  times: PrayerTimes,
  config: Parameters<typeof reminderMinute>[2],
) {
  announced = { name };
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {
    if (announced?.name === name) announced = null;
  }, NOTICE_MS);
  // A granted host hears the adhan-side reminder; a denied or unsupported
  // one answers false, and the page's own notice above still stands.
  const label = m.islamic_prayer_name({ name });
  const at = reminderMinute(times, name, config);
  const time = at === null ? "" : clock(at);
  raiseNotification(
    m.islamic_solah_reminder_title(),
    time === "" ? label : m.islamic_solah_reminder_body({ name: label, time }),
  );
}

/** Minutes-of-day as the times table writes them. */
function clock(minutes: number): string {
  const h = Math.floor(minutes / 60) % 24;
  const mm = Math.round(minutes % 60);
  return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

/** Starts the scheduler and returns its stop. A prayer due at the very
 *  first tick is announced at once, so a page opened mid-minute still
 *  speaks. */
export function startSolahReminders(): () => void {
  /** The day:name marks of what has spoken, so a reminder answers once a
   *  day, not again at every tick. */
  const fired = new SvelteSet<string>();

  const tick = () => {
    const now = new SvelteDate();
    const config = solahConfig();
    const times = todayTimes(now, config);
    if (times === null) return;
    const day = hijriDayKey(now);
    for (const key of [...fired]) if (!key.startsWith(`${day}:`)) fired.delete(key);
    const due = reminderDue(times, now.getHours() * 60 + now.getMinutes(), config, fired, day);
    if (due === null) return;
    fired.add(`${day}:${due}`);
    announce(due, times, config);
  };

  tick();
  if (typeof document === "undefined") return () => {};
  return everyWhileVisible(TICK_MS, tick);
}
