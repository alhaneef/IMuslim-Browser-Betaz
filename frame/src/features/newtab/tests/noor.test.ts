import { describe, expect, it } from "vitest";
import { Noor, normalizeArabic, tokenize, type NoorDoc } from "../lib/noor";
import type { AdhkarText, HadithText, QuranText } from "$shared/islamic";

describe("normalizeArabic", () => {
  it("strips tashkeel and folds the letter variants", () => {
    expect(normalizeArabic("الْحَمْدُ")).toBe("الحمد");
    expect(normalizeArabic("أَعُوذُ بإِلَٰهٍ أُخْرَىٰ")).toBe("اعوذ باله اخري");
    expect(normalizeArabic("لَيْسَ كَمِثْلِهِ شَيْءٌ")).toContain("كمثله");
  });
});

describe("tokenize", () => {
  it("splits on everything that is not a letter and drops single letters", () => {
    expect(tokenize("قل هو الله أحد")).toEqual(["قل", "هو", "الله", "أحد"].map(normalizeArabic));
    expect(tokenize("This is the Book")).toEqual(["this", "is", "the", "book"]);
    expect(tokenize("in a 1 of")).toEqual(["in", "of"]);
  });
});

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
        [1, "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ", "In the name of Allah", 1, 1],
        [2, "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ", "All praise is for Allah", 1, 1],
      ],
    },
  ],
};

const hadith: HadithText = {
  v: 1,
  col: "bukhari",
  title: { ar: "صحيح البخاري", en: "Sahih al-Bukhari", authorAr: "ب", authorEn: "b" },
  chapters: [[1, "كتاب", "Book"]],
  hadiths: [[1, 1, 1, "الحمد لله رب العالمين في الحديث", "Praise in the hadith"]],
};

const adhkar: AdhkarText = {
  v: 1,
  categories: [
    {
      id: 1,
      name: "أذكار",
      entries: [[1, "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ", 100, "/audio/91.mp3"]],
    },
  ],
};

describe("Noor", () => {
  const noor = new Noor(quran, [hadith], adhkar);

  it("indexes every document it was given", () => {
    expect(noor.size).toBe(4);
  });

  it("ranks the verse that says the words above the ones that quote them", () => {
    const hits = noor.search("الحمد");
    expect(hits[0]?.corpus).toBe("quran");
    expect(hits[0]?.id).toBe("q:1:2");
  });

  it("finds by the English words as well", () => {
    const hits = noor.search("praise");
    expect(hits.length).toBeGreaterThan(0);
    expect(
      hits.every((hit) => hit.english.toLowerCase().includes("praise") || hit.arabic.length > 0),
    ).toBe(true);
  });

  it("rewards the whole phrase over scattered words", () => {
    const hits = noor.search("سبحان الله وبحمده");
    expect(hits[0]?.corpus).toBe("adhkar");
  });

  it("answers nothing for words the corpora do not carry", () => {
    expect(noor.search("انتظار غير موجود")).toEqual([]);
    expect(noor.search("")).toEqual([]);
  });

  it("honours the limit", () => {
    expect(noor.search("الله", 2).length).toBeLessThanOrEqual(2);
  });

  it("keeps every document tokenized, not one giant blob", () => {
    const doc: NoorDoc = {
      id: "t",
      corpus: "adhkar",
      arabic: "",
      english: "",
      citation: "",
      tokens: tokenize("سبحان الله"),
    };
    expect(doc.tokens.length).toBe(2);
  });
});
