import { describe, expect, it } from "vitest";
import { attributionOf, citeLabel, searchCitations, type CitationCorpora } from "../lib/cite";

/** A synthetic stand-in for the bundled corpora: two surahs with three ayat
 *  each and a handful of hadith, enough to answer a search honestly. */
const corpora: CitationCorpora = {
  quran: {
    v: 1,
    surahs: [
      {
        n: 1,
        name: "سُورَةُ ٱلْفَاتِحَةِ",
        en: "Al-Faatiha",
        tr: "The Opening",
        rev: "Meccan",
        ayahs: [
          [1, "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ", "All praise is due to Allah", 1, 1],
          [2, "ٱلرَّحْمَٰنِ ٱلرَّحِيمِ", "The Most Gracious, the Most Merciful", 1, 1],
          [3, "مَٰلِكِ يَوْمِ ٱلدِّينِ", "Master of the Day of Judgment", 1, 1],
        ],
      },
      {
        n: 2,
        name: "سُورَةُ ٱلْبَقَرَةِ",
        en: "Al-Baqarah",
        tr: "The Cow",
        rev: "Meccan",
        ayahs: [
          [
            255,
            "ٱللَّهُ لَا إِلَٰهَ إِلَّا هُوَ ٱلْحَىُّ ٱلْقَيُّومُ",
            "Allah, there is no deity except Him, the Ever-Living, the Sustainer",
            3,
            3,
          ],
          [
            286,
            "لَا يُكَلِّفُ ٱللَّهُ نَفْسًا إِلَّا وُسْعَهَا",
            "Allah does not charge a soul except with what it can bear",
            3,
            4,
          ],
        ],
      },
    ],
  },
  bukhari: {
    v: 1,
    col: "bukhari",
    title: { ar: "صحيح البخاري", en: "Sahih al-Bukhari", authorAr: "", authorEn: "" },
    chapters: [[1, "كتاب الإيمان", "Book of Faith"]],
    hadiths: [
      [1, 1, 1, "إنما الأعمال بالنيات", "Deeds are judged only by intentions"],
      [2, 7, 1, "البر حسن الخلق", "Righteousness is good character"],
      [
        3,
        13,
        1,
        "لا يؤمن أحدكم حتى يحب لأخيه ما يحب لنفسه",
        "None of you believes until he loves for his brother what he loves for himself",
      ],
    ],
  },
  muslim: {
    v: 1,
    col: "muslim",
    title: { ar: "صحيح مسلم", en: "Sahih Muslim", authorAr: "", authorEn: "" },
    chapters: [[1, "كتاب الإيمان", "Book of Faith"]],
    hadiths: [
      [
        1,
        65,
        1,
        "الإسلام أن تشهد أن لا إله إلا الله",
        "Islam is to testify that there is no deity but Allah",
      ],
    ],
  },
};

describe("citeLabel", () => {
  it("says the citation as a reader would", () => {
    expect(citeLabel("quran", "2:255")).toBe("Qur'an 2:255");
    expect(citeLabel("hadith", "bukhari 123")).toBe("Sahih al-Bukhari 123");
    expect(citeLabel("hadith", "muslim 65")).toBe("Sahih Muslim 65");
    expect(citeLabel("hadith", "bukhari")).toBe("Sahih al-Bukhari");
  });
});

describe("attributionOf", () => {
  it("names the corpus the words come from", () => {
    expect(attributionOf("quran", "2:255")).toContain("Sahih International");
    expect(attributionOf("hadith", "bukhari 123")).toContain("al-Bukhari");
    expect(attributionOf("hadith", "muslim 65")).toContain("Muslim");
  });
});

describe("searchCitations", () => {
  it("answers nothing for an empty query", () => {
    expect(searchCitations("", corpora)).toEqual([]);
    expect(searchCitations("   ", corpora)).toEqual([]);
  });

  it("finds an ayah by its English words", () => {
    const answers = searchCitations("Ever-Living Sustainer", corpora);
    expect(answers).toHaveLength(1);
    expect(answers[0]).toMatchObject({ kind: "quran", ref: "2:255" });
    expect(answers[0]!.label).toContain("Al-Baqarah 2:255");
  });

  it("finds a hadith by its English words, attributed", () => {
    const answers = searchCitations("brother loves", corpora);
    expect(answers).toHaveLength(1);
    expect(answers[0]).toMatchObject({ kind: "hadith", ref: "bukhari 13" });
    expect(answers[0]!.label).toBe("Sahih al-Bukhari 13");
  });

  it("matches Arabic without the vowel marks", () => {
    const answers = searchCitations("الحمد لله", corpora);
    expect(answers[0]).toMatchObject({ kind: "quran", ref: "1:1" });
  });

  it("answers a whole reference typed alone with that citation first", () => {
    const answers = searchCitations("2:255", corpora);
    expect(answers[0]).toMatchObject({ kind: "quran", ref: "2:255" });
    const byNumber = searchCitations("bukhari 7", corpora);
    expect(byNumber[0]).toMatchObject({ kind: "hadith", ref: "bukhari 7" });
  });

  it("keeps every word of the query, so stray words answer nothing", () => {
    expect(searchCitations("sustainer spaceship", corpora)).toEqual([]);
  });
});
