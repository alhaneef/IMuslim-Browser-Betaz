/** Noor: the search that runs on the bundled corpora, on the device, with
 *  nothing leaving the browser. The index is built once per session over
 *  the Qur'an, the two Sahih collections and Hisn Muslim; the queries are
 *  normalized the way Arabic script is actually written (tashkeel dropped,
 *  alef and hamza forms unified, ta marbuta read as ha), so what a person
 *  types finds what the text says. Ranking is a small BM25 with the Qur'an
 *  weighted above the rest when a verse contains the words. */

import type { AdhkarText, HadithText, QuranText } from "$shared/islamic";

export type NoorDoc = {
  id: string;
  corpus: "quran" | "hadith" | "adhkar";
  /** The primary Arabic text, unmodified for display. */
  arabic: string;
  /** The English line shown under it, when the corpus has one. */
  english: string;
  /** The citation, such as "Al-Baqarah 2:255" or "Sahih al-Bukhari 123". */
  citation: string;
  /** The words actually indexed, for snippet narrowing. */
  tokens: string[];
};

export type NoorHit = NoorDoc & { score: number };

/** Strip the diacritics and fold the letter variants, so search follows
 *  writing, not orthography. */
export function normalizeArabic(text: string): string {
  return text
    .replace(/[\u064B-\u0652\u0670\u0640]/gu, "")
    .replace(/[\u0622\u0623\u0625\u0671]/gu, "\u0627")
    .replace(/\u0624/gu, "\u0648")
    .replace(/\u0626/gu, "\u064A")
    .replace(/\u0629/gu, "\u0647")
    .replace(/\u0649/gu, "\u064A");
}

export function tokenize(text: string): string[] {
  return normalizeArabic(text)
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 1);
}

function buildDocs(quran: QuranText, hadith: HadithText[], adhkar: AdhkarText): NoorDoc[] {
  const docs: NoorDoc[] = [];
  for (const surah of quran.surahs) {
    for (const [n, arabic, english] of surah.ayahs) {
      docs.push({
        id: `q:${surah.n}:${n}`,
        corpus: "quran",
        arabic,
        english,
        citation: `${surah.en} ${surah.n}:${n}`,
        tokens: tokenize(`${arabic} ${english}`),
      });
    }
  }
  for (const text of hadith) {
    for (const [id, num, , ar, en] of text.hadiths) {
      docs.push({
        id: `h:${text.col}:${id}`,
        corpus: "hadith",
        arabic: ar,
        english: en,
        citation: `${text.title.en} ${num}`,
        tokens: tokenize(`${ar} ${en}`),
      });
    }
  }
  for (const category of adhkar.categories) {
    for (const [id, entryText, , audio] of category.entries) {
      docs.push({
        id: `a:${category.id}:${id}`,
        corpus: "adhkar",
        arabic: entryText,
        english: "",
        citation: category.name,
        tokens: tokenize(entryText),
      });
      void audio;
    }
  }
  return docs;
}

/** The engine over a session's corpora. Build once, query many. */
export class Noor {
  readonly #docs: NoorDoc[];
  readonly #postings = new Map<string, Map<number, number>>();
  readonly #sizes: number[] = [];
  readonly #avgLength: number;

  constructor(quran: QuranText, hadith: HadithText[], adhkar: AdhkarText) {
    this.#docs = buildDocs(quran, hadith, adhkar);
    let total = 0;
    for (const [index, doc] of this.#docs.entries()) {
      this.#sizes.push(doc.tokens.length);
      total += doc.tokens.length;
      for (const term of new Set(doc.tokens)) {
        let posting = this.#postings.get(term);
        if (!posting) {
          posting = new Map();
          this.#postings.set(term, posting);
        }
        posting.set(index, (posting.get(index) ?? 0) + 1);
      }
    }
    this.#avgLength = this.#docs.length > 0 ? total / this.#docs.length : 1;
  }

  get size(): number {
    return this.#docs.length;
  }

  /** The ranked hits for a query, Qur'an first among equals. Empty when
   *  the query carries no known word. */
  search(query: string, limit = 12): NoorHit[] {
    const terms = tokenize(query);
    if (terms.length === 0) return [];
    const scores = new Map<number, number>();
    for (const term of new Set(terms)) {
      const posting = this.#postings.get(term);
      if (!posting) continue;
      const idf = Math.log(1 + (this.#docs.length - posting.size + 0.5) / (posting.size + 0.5));
      for (const [index, count] of posting) {
        const size = this.#sizes[index] ?? 1;
        const fit = (count * 2.2) / (count + 1.2 * (size / this.#avgLength));
        const weight = this.#docs[index]?.corpus === "quran" ? 1.15 : 1;
        scores.set(index, (scores.get(index) ?? 0) + idf * fit * weight);
      }
    }
    const hits: NoorHit[] = [];
    for (const [index, score] of scores) {
      const doc = this.#docs[index];
      if (!doc) continue;
      // A phrase that appears whole is worth more than scattered words.
      const needle = normalizeArabic(query).trim();
      const bonus = needle.length > 3 && normalizeArabic(doc.arabic).includes(needle) ? 2.5 : 0;
      hits.push({ ...doc, score: score + bonus });
    }
    hits.sort((a, b) => b.score - a.score);
    return hits.slice(0, limit);
  }
}
