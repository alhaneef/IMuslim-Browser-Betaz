import { beforeEach, describe, expect, it, vi } from "vitest";
import { hijriDayKey, prayerTimes } from "$shared/islamic";
import { solahLock } from "../lock.svelte";

/** The preferences store, answered for: the lock reads its config and writes
 *  its marks here, exactly as the durable store would keep them. */
const prefs = vi.hoisted(() => {
  const store = new Map<string, string>();
  return {
    store,
    preferences: {
      value: (key: string) => store.get(key) ?? "",
      set: vi.fn(async (key: string, next: string) => {
        store.set(key, next);
      }),
    },
  };
});

vi.mock("$domain/preferences", () => ({ preferences: prefs.preferences }));

const makkah = { latitude: 21.4225, longitude: 39.8262 };
const at = new Date(2026, 11, 9, 12);
const times = prayerTimes(at, makkah, "MWL", {});
const day = hijriDayKey(at);

/** A moment `minutes` into that day. */
const minute = (minutes: number): Date =>
  new Date(2026, 11, 9, Math.floor(minutes / 60), minutes % 60, 0, 0);

const seedConfig = (over: Record<string, unknown> = {}) => {
  prefs.store.set(
    "islamic.solah",
    JSON.stringify({
      latitude: makkah.latitude,
      longitude: makkah.longitude,
      convention: "MWL",
      asr: "standard",
      iqomah: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
      strict: false,
      exempt: false,
      lock: { at: "iqomah" },
      reminders: { enabled: true, at: "adhan", per: {} },
      ...over,
    }),
  );
};

const confirmed = (): Record<string, boolean> =>
  JSON.parse(prefs.store.get("islamic.lock-confirmations") ?? "{}") as Record<string, boolean>;

const snoozed = (): Record<string, number> =>
  JSON.parse(prefs.store.get("islamic.lock-snooze") ?? "{}") as Record<string, number>;

describe("the solah lock", () => {
  beforeEach(() => {
    prefs.store.clear();
    prefs.preferences.set.mockClear();
    solahLock.hold(null);
    solahLock.evaluate(new Date(2000, 0, 1, 12));
  });

  it("stands at the chosen moment and through its window", () => {
    seedConfig();
    solahLock.evaluate(minute(times.dhuhr));
    expect(solahLock.state()?.prayer).toBe("dhuhr");
    expect(solahLock.gate()).toBe(true);
    solahLock.evaluate(minute(times.dhuhr + 19));
    expect(solahLock.state()?.prayer).toBe("dhuhr");
    solahLock.evaluate(minute(times.dhuhr + 25));
    expect(solahLock.state()).toBeNull();
    expect(solahLock.gate()).toBe(false);
  });

  it("never stands before the moment, nor for the exempt", () => {
    seedConfig();
    solahLock.evaluate(minute(times.dhuhr - 1));
    expect(solahLock.state()).toBeNull();
    seedConfig({ exempt: true });
    solahLock.evaluate(minute(times.dhuhr));
    expect(solahLock.state()).toBeNull();
    expect(solahLock.gate()).toBe(false);
  });

  it("shows strictness in the state the modal reads", () => {
    seedConfig({ strict: true });
    solahLock.evaluate(minute(times.asr));
    expect(solahLock.state()?.strict).toBe(true);
    expect(solahLock.state()?.prayer).toBe("asr");
  });

  it("records what the gate refused while it stands", () => {
    seedConfig();
    solahLock.evaluate(minute(times.dhuhr));
    solahLock.hold("example.com/reading");
    expect(solahLock.held()).toBe("example.com/reading");
    // A new tab carries no address of its own.
    solahLock.hold(null);
    expect(solahLock.held()).toBeNull();
  });

  it("lifts on confirmation and stays lifted for the day", async () => {
    seedConfig();
    solahLock.evaluate(minute(times.dhuhr));
    expect(solahLock.gate()).toBe(true);
    await solahLock.confirm(minute(times.dhuhr));
    expect(solahLock.state()).toBeNull();
    expect(solahLock.held()).toBeNull();
    expect(confirmed()[`${day}:dhuhr`]).toBe(true);
    // The same minute met again — a reopen, a refocus — stands nothing.
    solahLock.evaluate(minute(times.dhuhr + 1));
    expect(solahLock.state()).toBeNull();
    // Another prayer is still its own.
    solahLock.evaluate(minute(times.maghrib));
    expect(solahLock.state()?.prayer).toBe("maghrib");
  });

  it("puts a gentle lock away for the snooze, then it stands again", async () => {
    seedConfig();
    solahLock.evaluate(minute(times.maghrib));
    await solahLock.snooze(5, minute(times.maghrib));
    expect(solahLock.state()).toBeNull();
    expect(snoozed()[`${day}:maghrib`]).toBe(times.maghrib + 5);
    solahLock.evaluate(minute(times.maghrib + 3));
    expect(solahLock.state()).toBeNull();
    solahLock.evaluate(minute(times.maghrib + 6));
    expect(solahLock.state()?.prayer).toBe("maghrib");
  });

  it("keeps only the day's marks in the store", async () => {
    seedConfig();
    prefs.store.set("islamic.lock-confirmations", JSON.stringify({ "1448-6-8:fajr": true }));
    solahLock.evaluate(minute(times.isha));
    await solahLock.confirm(minute(times.isha));
    const marks = confirmed();
    expect(marks[`${day}:isha`]).toBe(true);
    expect(marks["1448-6-8:fajr"]).toBeUndefined();
  });

  it("keeps nothing standing when no place is set", () => {
    seedConfig({ latitude: null, longitude: null });
    solahLock.evaluate(minute(times.dhuhr));
    expect(solahLock.state()).toBeNull();
    expect(solahLock.gate()).toBe(false);
  });
});
