/** The solah lock: when a prayer's moment arrives, the browser holds its
 *  navigation until the person has performed the solah and says so. The
 *  confirmations and snoozes are durable — written to the preferences — so
 *  reopening or focusing the window re-presents the modal only while the
 *  prayer still stands unpaid. While a lock is held, the tabs funnel's gate
 *  refuses new navigation here, at the tier every intent passes
 *  (PRODUCT-SPECS 3.5, 6): the frame enforces the lock, it does not merely
 *  hide the way through. */

import { preferences } from "$domain/preferences";
import { hijriDayKey, prayerTimes } from "$shared/islamic";
import {
  LOCK_GRACE,
  SOLAH_DEFAULT,
  lockDue,
  lockMinute,
  type SolahConfig,
  type SolahPrayer,
} from "$shared/islamic/solah";
import { everyWhileVisible } from "$shared/lib/visible-interval";
import { SvelteDate } from "svelte/reactivity";

export type SolahLockState = {
  prayer: SolahPrayer;
  adhan: number;
  iqomah: number | null;
  /** The minute the lock stood at. */
  at: number;
  /** The minute its window lifts. */
  lifts: number;
  /** Strict: only the confirmation lifts it; no snooze is offered. */
  strict: boolean;
};

const CONFIG_KEY = "islamic.solah";
const CONFIRMED_KEY = "islamic.lock-confirmations";
const SNOOZED_KEY = "islamic.lock-snooze";
/** How often a showing page re-asks whether a lock stands. */
const TICK_MS = 30_000;

type Marks = Record<string, boolean>;
type Snoozes = Record<string, number>;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = preferences.value(key as never);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    return typeof parsed === "object" && parsed !== null ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

async function writeJson(key: string, value: object): Promise<void> {
  try {
    await preferences.set(key as never, JSON.stringify(value));
  } catch {
    // An unwritable mark is an honest one: the lock re-presents, and the
    // person confirms again rather than being waved through.
  }
}

function solahConfig(): SolahConfig {
  return readJson(CONFIG_KEY, SOLAH_DEFAULT);
}

function timesFor(now: Date, config: SolahConfig): ReturnType<typeof prayerTimes> | null {
  if (config.latitude === null || config.longitude === null) return null;
  return prayerTimes(
    now,
    { latitude: config.latitude, longitude: config.longitude },
    config.convention,
    { asr: config.asr },
  );
}

let current = $state.raw<SolahLockState | null>(null);
let held = $state.raw<string | null>(null);

/** Decides whether a lock stands at `now` — the same computation on every
 *  tick, on focus and on the way back from a hidden page. A prayer already
 *  confirmed today never stands again, and a snoozed one stands only once
 *  its snooze has passed. */
function evaluate(now: Date = new SvelteDate()): void {
  const config = solahConfig();
  const times = timesFor(now, config);
  if (times === null) {
    if (current !== null) {
      current = null;
      held = null;
    }
    return;
  }
  const minutesNow = now.getHours() * 60 + now.getMinutes();
  const due = lockDue(times, minutesNow, config);
  if (due === null) {
    if (current !== null) {
      current = null;
      held = null;
    }
    return;
  }
  const day = hijriDayKey(now);
  const confirmed = readJson<Marks>(CONFIRMED_KEY, {});
  if (confirmed[`${day}:${due.name}`] === true) return;
  const snoozes = readJson<Snoozes>(SNOOZED_KEY, {});
  const snoozedUntil = snoozes[`${day}:${due.name}`];
  if (typeof snoozedUntil === "number" && minutesNow < snoozedUntil) return;
  const at = lockMinute(times, due.name, config);
  if (at === null) return;
  current = {
    prayer: due.name,
    adhan: due.adhan,
    iqomah: due.iqomah,
    at,
    lifts: at + LOCK_GRACE,
    strict: config.strict,
  };
}

/** Keeps only the day's marks, so the store never grows a year old. */
function pruned(marks: Record<string, unknown>, day: string): Record<string, unknown> {
  const kept: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(marks))
    if (key.startsWith(`${day}:`)) kept[key] = value;
  return kept;
}

let watchers = 0;
let stopTick: (() => void) | null = null;
let onFocus: (() => void) | null = null;

export const solahLock = {
  /** The lock standing now, or null. Reading it in a template keeps the
   *  modal's arrival reactive. */
  state: () => current,
  /** The navigation the gate refused while the lock stood, when one was. */
  held: () => held,
  /** Whether new navigation is refused: the tabs funnel's gate. */
  gate: (): boolean => current !== null,
  /** Records an intent the gate refused, so the modal can say what it is
   *  holding. Null is a new tab, which carries no address of its own. */
  hold: (input: string | null): void => {
    held = input;
  },
  /** Runs the watch while the browser runs: a re-evaluation now, then every
   *  tick while the page shows, and again whenever it comes back — reopen
   *  and focus both re-present the modal until the prayer is confirmed. */
  watch: (): (() => void) => {
    watchers += 1;
    evaluate();
    if (watchers === 1) {
      stopTick =
        typeof document === "undefined" ? null : everyWhileVisible(TICK_MS, () => evaluate());
      if (typeof window !== "undefined") {
        onFocus = () => evaluate();
        window.addEventListener("focus", onFocus);
      }
    }
    return () => {
      watchers -= 1;
      if (watchers > 0) return;
      stopTick?.();
      stopTick = null;
      if (onFocus && typeof window !== "undefined") window.removeEventListener("focus", onFocus);
      onFocus = null;
    };
  },
  /** Re-asks whether a lock stands, right now. The clock is injectable so
   *  the tests can stand at a prayer's minute. */
  evaluate,
  /** "I have performed the solah": the lock lifts and the day's mark is
   *  written, so it never stands again today. The clock is injectable, the
   *  same one evaluate stood the lock with. */
  confirm: async (now: Date = new SvelteDate()): Promise<void> => {
    const standing = current;
    current = null;
    held = null;
    if (!standing) return;
    const day = hijriDayKey(now);
    const marks = pruned(readJson<Marks>(CONFIRMED_KEY, {}), day);
    marks[`${day}:${standing.prayer}`] = true;
    await writeJson(CONFIRMED_KEY, marks);
  },
  /** A gentle lock may be snoozed, in minutes chosen consciously: the
   *  modal is put away until the snooze passes, and the lock stands again
   *  on the next tick or focus while its window lasts. Strict has no
   *  snooze; only the confirmation lifts it. */
  snooze: async (minutes: number, now: Date = new SvelteDate()): Promise<void> => {
    const standing = current;
    current = null;
    held = null;
    if (!standing) return;
    const day = hijriDayKey(now);
    const snoozes = pruned(readJson<Snoozes>(SNOOZED_KEY, {}), day) as Snoozes;
    snoozes[`${day}:${standing.prayer}`] = now.getHours() * 60 + now.getMinutes() + minutes;
    await writeJson(SNOOZED_KEY, snoozes);
  },
};
