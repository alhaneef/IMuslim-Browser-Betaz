import { describe, expect, it } from "vitest";
import { validateAdhkar, validateIntegrity, validateQuran } from "../corpus";

describe("validateQuran", () => {
  const good = {
    v: 1,
    surahs: [
      {
        n: 1,
        name: "سُورَةُ ٱلْفَاتِحَةِ",
        en: "Al-Faatiha",
        tr: "The Opening",
        rev: "Meccan",
        ayahs: [],
      },
    ],
  };

  it("fails closed on a corpus that is not the whole Qur'an", () => {
    expect(() => validateQuran(good)).toThrow(/114 surahs/);
  });

  it("fails closed on malformed ayah rows", () => {
    const broken = {
      v: 1,
      surahs: Array.from({ length: 114 }, (_, i) => ({
        n: i + 1,
        name: `s${i}`,
        en: `e${i}`,
        tr: `t${i}`,
        rev: "Meccan",
        ayahs: i === 0 ? [[1, "", "empty arabic", 1, 1]] : [[1, "نص", "text", 1, 1]],
      })),
    };
    expect(() => validateQuran(broken)).toThrow(/ayah row malformed/);
  });

  it("accepts a whole, well-formed corpus", () => {
    // A synthetic whole: 113 surahs of 55 ayat and one of 21 make the
    // full 6,236 the validator insists on.
    const whole = {
      v: 1,
      surahs: Array.from({ length: 114 }, (_, i) => ({
        n: i + 1,
        name: `س${i}`,
        en: `s${i}`,
        tr: `t${i}`,
        rev: "Meccan",
        ayahs: Array.from({ length: i < 113 ? 55 : 21 }, (_, a) => [
          a + 1,
          `نص ${i}`,
          `text ${i}`,
          1,
          1,
        ]),
      })),
    };
    expect(validateQuran(whole).surahs).toHaveLength(114);
  });
});

describe("validateAdhkar", () => {
  it("fails closed on entries without text", () => {
    const broken = {
      v: 1,
      categories: [{ id: 1, name: "cat", entries: [[1, "", 1, ""]] }],
    };
    expect(() => validateAdhkar(broken)).toThrow(/entry malformed/);
  });

  it("accepts well-formed categories", () => {
    const good = {
      v: 1,
      categories: [{ id: 1, name: "cat", entries: [[1, "نص", 3, "/audio/1.mp3"]] }],
    };
    expect(validateAdhkar(good).categories).toHaveLength(1);
  });
});

describe("validateIntegrity", () => {
  it("accepts a proper digest map and rejects malformed digests", () => {
    expect(
      validateIntegrity({ v: 1, sha256: { "quran.json": "a".repeat(64) } }).sha256["quran.json"],
    ).toHaveLength(64);
    expect(() => validateIntegrity({ v: 1, sha256: { "quran.json": "zz" } })).toThrow(/malformed/);
    expect(() => validateIntegrity({ v: 2, sha256: {} })).toThrow(/version/);
  });
});
