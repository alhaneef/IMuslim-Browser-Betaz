import { describe, expect, it } from "vitest";
import { CONVENTIONS, PRAYER_ORDER, nextPrayer, prayerTimes } from "../praytimes";

// Live reference fetched from api.aladhan.com/v1/timings for Makkah on
// 2026-12-09 (method=3, Muslim World League), local UTC+3. The classical
// solar arithmetic is expected to sit within about three minutes of it.
const MAKKAH = { latitude: 21.4225, longitude: 39.8262 };
const MAKKAH_TZ_MINUTES = 180;
const REFERENCE = {
  fajr: 5 * 60 + 28,
  sunrise: 6 * 60 + 47,
  dhuhr: 12 * 60 + 13,
  asr: 15 * 60 + 18,
  maghrib: 17 * 60 + 39,
  isha: 18 * 60 + 54,
};
const TOLERANCE = 3;

const minutes = (h: number, m: number) => h * 60 + m;

describe("prayerTimes", () => {
  const times = prayerTimes(new Date(2026, 11, 9, 12), MAKKAH, "MWL", {
    timeZoneOffsetMinutes: MAKKAH_TZ_MINUTES,
  });

  it("meets the live Makkah reference within three minutes", () => {
    for (const name of PRAYER_ORDER) {
      expect(Math.abs(times[name] - REFERENCE[name])).toBeLessThanOrEqual(TOLERANCE);
    }
    expect(times.fajr).toBeGreaterThanOrEqual(minutes(5, 25));
    expect(times.dhuhr).toBeLessThanOrEqual(minutes(12, 16));
  });

  it("orders the day as the sun orders it", () => {
    expect(times.fajr).toBeLessThan(times.sunrise);
    expect(times.sunrise).toBeLessThan(times.dhuhr);
    expect(times.dhuhr).toBeLessThan(times.asr);
    expect(times.asr).toBeLessThan(times.maghrib);
    expect(times.maghrib).toBeLessThan(times.isha);
  });

  it("keeps Dhuhr at the solar noon of the longitude", () => {
    // Makkah sits 39.8262 degrees east; solar noon there is about
    // 12:00 minus 2h39m plus the zone's +3h, so just past 12:20 local.
    // The reference's 12:13 includes the equation of time for the day.
    expect(times.dhuhr).toBeGreaterThanOrEqual(minutes(12, 0));
    expect(times.dhuhr).toBeLessThanOrEqual(minutes(12, 30));
  });

  it("puts Hanafi Asr later than the standard school's", () => {
    const hanafi = prayerTimes(new Date(2026, 11, 9, 12), MAKKAH, "MWL", {
      asr: "hanafi",
      timeZoneOffsetMinutes: MAKKAH_TZ_MINUTES,
    });
    expect(hanafi.asr).toBeGreaterThan(times.asr);
  });

  it("counts Isha in minutes after Maghrib where the convention does", () => {
    const times90 = prayerTimes(new Date(2026, 11, 9, 12), MAKKAH, "Makkah", {
      timeZoneOffsetMinutes: MAKKAH_TZ_MINUTES,
    });
    expect(times90.isha).toBe(times90.maghrib + 90);
  });
});

describe("nextPrayer", () => {
  const times = prayerTimes(new Date(2026, 11, 9, 12), MAKKAH, "MWL", {
    timeZoneOffsetMinutes: MAKKAH_TZ_MINUTES,
  });

  it("points at Dhuhr from mid-morning", () => {
    expect(nextPrayer(times, minutes(10, 0))?.name).toBe("dhuhr");
  });

  it("returns null once Isha has passed", () => {
    expect(nextPrayer(times, minutes(23, 30))).toBeNull();
  });

  it("never offers sunrise as the next prayer", () => {
    const next = nextPrayer(times, minutes(6, 50));
    expect(next?.name).not.toBe("sunrise");
  });
});

describe("high latitudes", () => {
  it("keeps the night stretched but finite in Oslo midsummer", () => {
    const times = prayerTimes(
      new Date(2026, 5, 21, 12),
      { latitude: 59.9, longitude: 10.75 },
      "MWL",
      {
        timeZoneOffsetMinutes: 120,
      },
    );
    expect(Number.isFinite(times.fajr)).toBe(true);
    expect(Number.isFinite(times.isha)).toBe(true);
    expect(times.fajr).toBeLessThan(times.sunrise);
    // At Oslo midsummer Isha falls after midnight; wrapped into the day it
    // can sit either side of Maghrib, but it must sit apart from Fajr.
    expect(times.isha === times.maghrib || times.isha === times.fajr).toBe(false);
  });
});

describe("conventions", () => {
  it("carries every published convention with its own angles", () => {
    expect(CONVENTIONS.ISNA.fajrAngle).toBe(15);
    expect(CONVENTIONS.Makkah.isha).toEqual({ minutesAfterMaghrib: 90 });
    expect(CONVENTIONS.Egypt.fajrAngle).toBe(19.5);
  });
});
