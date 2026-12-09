import { describe, expect, it } from "vitest";
import {
  adhkarOfMoment,
  ayahOfDay,
  hadithOfDay,
  seededDraw,
  seedOfHijriDay,
  skyAdhkarSequence,
  type AdhkarText,
  type HadithText,
  type QuranText,
} from "../daily";

const HIJRI_DAY = { year: 1448, month: 6, day: 29 };

const quran: QuranText = {
  v: 1,
  surahs: [
    {
      n: 1,
      name: "سُورَةُ ٱلْفَاتِحَةِ",
      en: "Al-Faatiha",
      tr: "The Opening",
      rev: "Meccan",
      ayahs: [
        [1, "بِسْمِ ٱللَّهِ", "In the name of Allah", 1, 1],
        [2, "ٱلْحَمْدُ لِلَّهِ", "All praise is for Allah", 1, 1],
      ],
    },
    {
      n: 2,
      name: "سُورَةُ ٱلْبَقَرَةِ",
      en: "Al-Baqarah",
      tr: "The Cow",
      rev: "Medinan",
      ayahs: [
        [1, "الم", "Alif Laam Meem", 2, 1],
        [2, "ذَٰلِكَ ٱلْكِتَٰبُ", "This is the Book", 2, 1],
      ],
    },
  ],
};

const hadith: HadithText = {
  v: 1,
  col: "bukhari",
  title: {
    ar: "صحيح البخاري",
    en: "Sahih al-Bukhari",
    authorAr: "البخاري",
    authorEn: "al-Bukhari",
  },
  chapters: [[1, "كتاب بدء الوحي", "Revelation"]],
  hadiths: [
    [1, 1, 1, "حديث أول", "First hadith"],
    [2, 2, 1, "حديث ثانٍ", "Second hadith"],
  ],
};

const adhkar: AdhkarText = {
  v: 1,
  categories: [
    {
      id: 1,
      name: "أذكار الصباح والمساء",
      entries: [
        [1, "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ", 1, "/audio/28.mp3"],
        [2, "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ", 100, "/audio/91.mp3"],
      ],
    },
    {
      id: 2,
      name: "أذكار النوم",
      entries: [[1, "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا", 1, "/audio/29.mp3"]],
    },
  ],
};

describe("ayahOfDay", () => {
  it("gives the same ayah for the same Hijri day", () => {
    const first = ayahOfDay(quran, HIJRI_DAY);
    const second = ayahOfDay(quran, HIJRI_DAY);
    expect(second).toEqual(first);
  });

  it("seeds each Hijri day its own draw", () => {
    const nextDay = { year: 1448, month: 6, day: 30 };
    expect(seedOfHijriDay(HIJRI_DAY)).not.toBe(seedOfHijriDay(nextDay));
    const ref = ayahOfDay(quran, nextDay);
    expect(ref.arabic.length).toBeGreaterThan(0);
    expect(ref.surah).toBeGreaterThanOrEqual(1);
  });

  it("resolves the ayah into its own surah", () => {
    const ref = ayahOfDay(quran, HIJRI_DAY);
    expect(ref.surah).toBeGreaterThanOrEqual(1);
    expect(ref.surah).toBeLessThanOrEqual(2);
    expect(ref.arabic.length).toBeGreaterThan(0);
    expect(ref.english.length).toBeGreaterThan(0);
    expect(ref.page).toBeGreaterThanOrEqual(1);
  });
});

describe("hadithOfDay", () => {
  it("draws from the collection and cites it", () => {
    const ref = hadithOfDay(hadith, HIJRI_DAY);
    expect(ref.collectionEn).toBe("Sahih al-Bukhari");
    expect([1, 2]).toContain(ref.number);
    expect(ref.arabic.length).toBeGreaterThan(0);
  });
});

describe("adhkarOfMoment", () => {
  it("draws from every category when the draw says so", () => {
    const seen = new Set<number>();
    const draw = seededDraw(7);
    for (let i = 0; i < 40; i += 1) {
      seen.add(adhkarOfMoment(adhkar, draw).categoryId);
    }
    expect([...seen].sort()).toEqual([1, 2]);
  });
});

describe("skyAdhkarSequence", () => {
  it("keeps the day sky on the morning-and-evening remembrances", () => {
    const picks = skyAdhkarSequence(adhkar, "day", seededDraw(3));
    expect(picks.length).toBeGreaterThan(0);
    for (const pick of picks) expect(pick.categoryId).toBe(1);
  });

  it("keeps the night sky on the sleeping remembrances", () => {
    const picks = skyAdhkarSequence(adhkar, "night", seededDraw(3));
    for (const pick of picks) expect(pick.categoryId).toBe(2);
  });

  it("never repeats a phrase within one sequence", () => {
    const picks = skyAdhkarSequence(adhkar, "day", seededDraw(11));
    const texts = picks.map((pick) => pick.text);
    expect(new Set(texts).size).toBe(texts.length);
  });
});

describe("seededDraw", () => {
  it("is stable for the same seed and spreads across the unit interval", () => {
    const a = seededDraw(42);
    const b = seededDraw(42);
    for (let i = 0; i < 10; i += 1) {
      expect(a()).toBe(b());
    }
    const spread = seededDraw(9);
    const values = Array.from({ length: 50 }, () => spread());
    expect(Math.min(...values)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...values)).toBeLessThan(1);
  });
});
