/** The day's portion: an ayah, a hadith and an adhkar chosen for the day, so
 *  the dashboard greets every Hijri day with the same companions no matter
 *  how many times the day is opened, and a different one the next day. The
 *  choice is a seeded draw over the bundled corpora, never a network call. */

import type { HijriDate } from "./hijri";

export type QuranText = {
  v: number;
  surahs: {
    n: number;
    name: string;
    en: string;
    tr: string;
    rev: string;
    ayahs: AyahRow[];
  }[];
};

/** One ayah: [number-in-surah, Uthmani text, English, mushaf page, juz]. */
export type AyahRow = readonly [number, string, string, number, number];

export type HadithText = {
  v: number;
  col: string;
  title: { ar: string; en: string; authorAr: string; authorEn: string };
  chapters: readonly (readonly [number, string, string])[];
  hadiths: readonly (readonly [number, number, number, string, string])[];
};

export type AdhkarText = {
  v: number;
  categories: {
    id: number;
    name: string;
    entries: readonly (readonly [number, string, number, string])[];
  }[];
};

/** A small, fast, well-distributed seeded draw (mulberry32), enough for
 *  choosing among texts; not a security primitive and never used as one. */
export function seededDraw(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A seed that changes with the Hijri day, so "the day's ayah" is the same
 *  ayah in every tab of that day. */
export function seedOfHijriDay(hijri: Pick<HijriDate, "year" | "month" | "day">): number {
  return hijri.year * 372 + hijri.month * 31 + hijri.day;
}

/** A draw from a list by index, folded into range and refusing an empty
 *  list: a corpus is never drawn from if it is not there. */
function pick<T>(list: readonly T[], index: number): T {
  if (list.length === 0) throw new RangeError("nothing to draw from");
  const folded = ((index % list.length) + list.length) % list.length;
  const item = list[folded];
  if (item === undefined) throw new RangeError("draw out of range");
  return item;
}

export type AyahRef = {
  surah: number;
  surahNameEn: string;
  surahNameAr: string;
  numberInSurah: number;
  arabic: string;
  english: string;
  page: number;
};

/** The day's ayah: one draw over all 6,236, resolved to its surah. */
export function ayahOfDay(
  quran: QuranText,
  hijri: Pick<HijriDate, "year" | "month" | "day">,
): AyahRef {
  const draw = seededDraw(seedOfHijriDay(hijri));
  const total = quran.surahs.reduce((sum, s) => sum + s.ayahs.length, 0);
  let pick = Math.floor(draw() * total);
  for (const surah of quran.surahs) {
    if (pick < surah.ayahs.length) {
      const [n, arabic, english, page] = row(surah.ayahs, pick);
      return {
        surah: surah.n,
        surahNameEn: surah.en,
        surahNameAr: surah.name,
        numberInSurah: n,
        arabic,
        english,
        page,
      };
    }
    pick -= surah.ayahs.length;
  }
  const last = quran.surahs.at(-1);
  if (!last) throw new RangeError("quran corpus has no surahs");
  const [n, arabic, english, page] = row(last.ayahs, last.ayahs.length - 1);
  return {
    surah: last.n,
    surahNameEn: last.en,
    surahNameAr: last.name,
    numberInSurah: n,
    arabic,
    english,
    page,
  };
}

/** An ayah row by index, narrowed. */
function row(list: QuranText["surahs"][number]["ayahs"], index: number): AyahRow {
  const folded = ((index % list.length) + list.length) % list.length;
  const item = list[folded];
  if (item === undefined) throw new RangeError("ayah draw out of range");
  return item;
}

export type HadithRef = {
  collection: string;
  collectionEn: string;
  number: number;
  chapterEn: string;
  arabic: string;
  english: string;
};

/** The day's hadith from a collection, drawn over that collection only. */
export function hadithOfDay(
  hadith: HadithText,
  hijri: Pick<HijriDate, "year" | "month" | "day">,
): HadithRef {
  const draw = seededDraw(seedOfHijriDay(hijri) ^ (hadith.col.length * 7919));
  const chapterName = (chapterId: number): string => {
    const found = hadith.chapters.find(([id]) => id === chapterId);
    return found ? found[2] : "";
  };
  const [, num, chapterId, arabic, english] = pick(
    hadith.hadiths,
    Math.floor(draw() * hadith.hadiths.length),
  );
  return {
    collection: hadith.title.ar,
    collectionEn: hadith.title.en,
    number: num,
    chapterEn: chapterName(chapterId),
    arabic,
    english,
  };
}

export type AdhkarRef = {
  category: string;
  categoryId: number;
  entry: number;
  text: string;
  count: number;
  audio: string;
};

/** An adhkar for the moment: a fresh draw each call, over the whole corpus. */
export function adhkarOfMoment(adhkar: AdhkarText, rand: () => number = Math.random): AdhkarRef {
  const category = pick(adhkar.categories, Math.floor(rand() * adhkar.categories.length));
  const entry = pick(category.entries, Math.floor(rand() * category.entries.length));
  return {
    category: category.name,
    categoryId: category.id,
    entry: entry[0],
    text: entry[1],
    count: entry[2],
    audio: entry[3],
  };
}

/** Short adhkar for the sky band: the sky carries brief authentic phrases,
 *  never whole supplication paragraphs, so the sky stays a sky. */
export function skyAdhkarSequence(
  adhkar: AdhkarText,
  kind: "day" | "night",
  rand: () => number = Math.random,
): AdhkarRef[] {
  // Day takes the morning-and-evening remembrances; night takes the
  // sleeping remembrances. Both pools are authentic by construction: they
  // are the corpus's own categories, filtered to the short phrases.
  const categoryIds = kind === "day" ? [1] : [2];
  const pool: AdhkarRef[] = [];
  for (const category of adhkar.categories) {
    if (!categoryIds.includes(category.id)) continue;
    for (const [id, text, count, audio] of category.entries) {
      if (text.length <= 140) {
        pool.push({
          category: category.name,
          categoryId: category.id,
          entry: id,
          text,
          count,
          audio,
        });
      }
    }
  }
  // A shuffled walk over the pool, so the sky changes without repeats.
  const picks: AdhkarRef[] = [];
  const remaining = [...pool];
  while (remaining.length > 0 && picks.length < 5) {
    const index = Math.floor(rand() * remaining.length);
    picks.push(pick(remaining, index));
    remaining.splice(index, 1);
  }
  return picks;
}
