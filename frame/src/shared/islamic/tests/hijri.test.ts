import { describe, expect, it } from "vitest";
import { HIJRI_MONTHS, formatHijriFirst, hijriDayKey, hijriOf } from "../hijri";

// The live reference, fetched from api.aladhan.com/v1/gToH on the day the
// foundation was laid (29 Jumada al-akhirah 1448 AH / 2026-12-09), agrees
// with the platform's own Umm al-Qura reckoning.
const THAT_DAY = new Date(2026, 11, 9, 12, 0, 0);

describe("hijriOf", () => {
  it("reads 2026-12-09 as 29 Jumada al-akhirah 1448, as the live source said", () => {
    const hijri = hijriOf(THAT_DAY);
    expect(hijri.year).toBe(1448);
    expect(hijri.month).toBe(6);
    expect(hijri.day).toBe(29);
    expect(hijri.monthEn).toBe(HIJRI_MONTHS[5]?.en);
  });

  it("walks the months in order, Muharram first", () => {
    expect(HIJRI_MONTHS.at(0)?.en).toBe("Muḥarram");
    expect(HIJRI_MONTHS.at(11)?.en).toBe("Dhuʾl-Ḥijjah");
    expect(HIJRI_MONTHS).toHaveLength(12);
  });
});

describe("hijriDayKey", () => {
  it("stamps the day for logs and seeds", () => {
    expect(hijriDayKey(THAT_DAY)).toBe("1448-06-29");
  });
});

describe("formatHijriFirst", () => {
  it("puts the Hijri date first and the Gregorian after it", () => {
    const line = formatHijriFirst(THAT_DAY);
    expect(line).toMatch(/^29 Jumādá al-ākhirah 1448 AH · /);
    expect(line).toMatch(/Wednesday, 09 December 2026$/);
  });
});
