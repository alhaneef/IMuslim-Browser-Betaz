import { describe, expect, it } from "vitest";
import { hijriMonthGrid } from "../lib/islamic-calendar";
import { islamicKind } from "../lib/islamic-apps";
import { inQuietHours, lockDue, nextSolah, type SolahConfig } from "../lib/islamic-state.svelte";
import { CONVENTIONS, prayerTimes } from "$shared/islamic";

describe("hijriMonthGrid", () => {
  const now = new Date(2026, 11, 9, 12);

  it("lays today's month out from the first day to the last", () => {
    const grid = hijriMonthGrid(1448, 6, now);
    expect(grid).not.toBeNull();
    expect(grid?.[0]?.hijriDay).toBe(1);
    expect(grid?.some((cell) => cell.isToday)).toBe(true);
    const last = grid?.at(-1);
    expect(last?.hijriDay).toBeLessThanOrEqual(30);
    // The days walk without a gap.
    grid?.forEach((cell, index) => {
      expect(cell.hijriDay).toBe(index + 1);
    });
  });

  it("marks the white days, the thirteenth to the fifteenth", () => {
    const grid = hijriMonthGrid(1448, 6, now);
    const white = grid?.filter((cell) => cell.whiteDay).map((cell) => cell.hijriDay);
    expect(white).toEqual([13, 14, 15]);
  });

  it("finds a neighbouring month by walking, and refuses a nonsense one", () => {
    expect(hijriMonthGrid(1448, 5, now)).not.toBeNull();
    expect(hijriMonthGrid(1448, 13, now)).toBeNull();
    expect(hijriMonthGrid(1448, 0, now)).toBeNull();
  });
});

describe("islamicKind", () => {
  it("accepts only the real surfaces", () => {
    expect(islamicKind("quran")).toBe("quran");
    expect(islamicKind("calendar")).toBe("calendar");
    expect(islamicKind("noor")).toBeNull();
  });
});

describe("nextSolah", () => {
  const makkah = { latitude: 21.4225, longitude: 39.8262 };
  const config: SolahConfig = {
    latitude: 21.4225,
    longitude: 39.8262,
    convention: "MWL",
    asr: "standard",
    iqomah: { fajr: 25, dhuhr: 15, asr: 15, maghrib: 10, isha: 15 },
    strict: false,
  };
  const times = prayerTimes(new Date(2026, 11, 9, 12), makkah, "MWL", {
    timeZoneOffsetMinutes: 180,
  });

  it("pairs the coming prayer with its Iqomah", () => {
    const next = nextSolah(times, 8 * 60, config);
    expect(next?.name).toBe("dhuhr");
    expect(next?.iqomah).toBe((times.dhuhr + 15) % 1440);
  });

  it("never offers sunrise, which has no iqomah", () => {
    for (let minute = 0; minute < 1440; minute += 7) {
      const next = nextSolah(times, minute, config);
      expect(next?.name).not.toBe("sunrise");
    }
  });

  it("wraps a past-midnight Iqomah into the day", () => {
    const lateTimes = { fajr: 300, sunrise: 400, dhuhr: 720, asr: 900, maghrib: 1080, isha: 1300 };
    const late: SolahConfig = { ...config, iqomah: { isha: 200 } };
    const next = nextSolah(lateTimes, 1250, late);
    expect(next?.name).toBe("isha");
    expect(next?.iqomah).toBe((1300 + 200) % 1440);
  });
});

describe("lockDue", () => {
  const makkah = { latitude: 21.4225, longitude: 39.8262 };
  const config: SolahConfig = {
    latitude: 21.4225,
    longitude: 39.8262,
    convention: "MWL",
    asr: "standard",
    iqomah: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
    strict: true,
  };
  const times = prayerTimes(new Date(2026, 11, 9, 12), makkah, "MWL", {
    timeZoneOffsetMinutes: 180,
  });

  it("stands at the Iqomah and within the grace window", () => {
    const due = lockDue(times, times.dhuhr, config);
    expect(due?.name).toBe("dhuhr");
    expect(lockDue(times, times.dhuhr + 19, config)?.name).toBe("dhuhr");
    expect(lockDue(times, times.dhuhr + 25, config)).toBeNull();
  });

  it("never stands before the Iqomah", () => {
    expect(lockDue(times, times.dhuhr - 1, config)).toBeNull();
  });
});

describe("inQuietHours", () => {
  it("honours a window over midnight", () => {
    const config = {
      minutes: 45,
      quietFrom: 22 * 60,
      quietTo: 6 * 60,
      presentation: "toast",
    } as const;
    expect(inQuietHours(23 * 60, config)).toBe(true);
    expect(inQuietHours(5 * 60, config)).toBe(true);
    expect(inQuietHours(7 * 60, config)).toBe(false);
  });

  it("honours a window inside the day, and no window at all", () => {
    const config = { minutes: 45, quietFrom: 600, quietTo: 700, presentation: "toast" } as const;
    expect(inQuietHours(650, config)).toBe(true);
    expect(inQuietHours(701, config)).toBe(false);
    expect(inQuietHours(650, { ...config, quietFrom: null, quietTo: null })).toBe(false);
  });
});

describe("conventions", () => {
  it("still carry every published method", () => {
    expect(Object.keys(CONVENTIONS)).toContain("Tehran");
  });
});
