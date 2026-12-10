/** Citations the notes editor keeps whole: an ayah or a hadith, quoted from
 *  the bundled, integrity-verified corpora with its attribution beside it.
 *  The picker searches what the app already bundles — never a network call —
 *  and answers an empty query with nothing. */

import type { HadithText, QuranText } from "$shared/islamic";

export type CitationCorpora = {
  quran: QuranText;
  bukhari: HadithText;
  muslim: HadithText;
};

/** One citation the picker offers: what it is, where it sits, and the words
 *  the note will keep. */
export type CiteMatch = {
  kind: "quran" | "hadith";
  /** "2:255" for the Qur'an, "bukhari 123" for a collection. */
  ref: string;
  label: string;
  english: string;
  arabic: string;
};

/** How many citations one query answers with: a picker is a choice, not a
 *  concordance. */
const LIMIT = 12;

/** The reference an `@` citation is written with, kept one line. */
function quranRef(surah: number, ayah: number): string {
  return `${surah}:${ayah}`;
}

function hadithRef(collection: "bukhari" | "muslim", number: number): string {
  return `${collection} ${number}`;
}

/** The citation as a reader says it aloud: "Qur'an 2:255", "Sahih al-Bukhari
 *  123". The reference alone must say what the words beside it are. */
export function citeLabel(kind: "quran" | "hadith", ref: string): string {
  if (kind === "quran") return `Qur'an ${ref}`;
  const [, collection = "", number = ""] = /^([a-z]+)\s*(\d*)$/u.exec(ref.trim()) ?? [];
  if (collection === "muslim") return `Sahih Muslim ${number}`.trim();
  if (collection === "bukhari") return `Sahih al-Bukhari ${number}`.trim();
  return `Sahih al-Bukhari ${ref}`.trim();
}

/** Where the words come from, as the corpora themselves declare it: the
 *  Uthmani text with the Sahih International translation, and the two
 *  Sahih collections as the public domain datasets carry them
 *  (PRODUCT-SPECS 5). */
export function attributionOf(kind: "quran" | "hadith", ref: string): string {
  if (kind === "quran") return "Uthmani text · Sahih International translation";
  if (/^muslim\b/u.test(ref.trim())) return "Sahih Muslim · public domain collection";
  return "Sahih al-Bukhari · public domain collection";
}

/** Arabic-script aware matching light: case folded, tashkeel and tatweel
 *  stripped, the alef forms brought together — so a query typed without the
 *  vowel marks still answers. */
function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFC")
    .replace(/[\u064B-\u0652\u0670\u0640]/gu, "")
    .replace(/[\u0623\u0625\u0622\u0671]/gu, "\u0627")
    .replace(/\s+/gu, " ")
    .trim();
}

/** The searchable rows, built once per corpora and remembered. Each row
 *  carries its citation and one folded string to match against. */
type Row = { match: CiteMatch; hay: string };

const rowsOf = new WeakMap<CitationCorpora, { quran: Row[]; hadith: Row[] }>();

function buildRows(corpora: CitationCorpora): { quran: Row[]; hadith: Row[] } {
  const quran: Row[] = [];
  for (const surah of corpora.quran.surahs) {
    for (const row of surah.ayahs) {
      const [n, arabic, english] = row;
      quran.push({
        match: {
          kind: "quran",
          ref: quranRef(surah.n, n),
          label: `${surah.en} ${quranRef(surah.n, n)}`,
          english,
          arabic,
        },
        hay: normalize(`${english} ${arabic} ${surah.en} ${surah.tr} ${surah.n}:${n}`),
      });
    }
  }
  const hadith: Row[] = [];
  for (const collection of ["bukhari", "muslim"] as const) {
    const text = collection === "bukhari" ? corpora.bukhari : corpora.muslim;
    for (const row of text.hadiths) {
      const [, number, , arabic, english] = row;
      hadith.push({
        match: {
          kind: "hadith",
          ref: hadithRef(collection, number),
          label: citeLabel("hadith", hadithRef(collection, number)),
          english,
          arabic,
        },
        hay: normalize(`${english} ${arabic} ${collection} ${number}`),
      });
    }
  }
  return { quran, hadith };
}

function rows(corpora: CitationCorpora): { quran: Row[]; hadith: Row[] } {
  let built = rowsOf.get(corpora);
  if (!built) {
    built = buildRows(corpora);
    rowsOf.set(corpora, built);
  }
  return built;
}

/** The citations a query answers with. Every word typed must appear in the
 *  ayah or the hadith — its English, its Arabic or its reference — and a
 *  whole reference typed alone ("2:255", "bukhari 123") answers that
 *  citation first. */
export function searchCitations(query: string, corpora: CitationCorpora): CiteMatch[] {
  const needle = normalize(query);
  if (needle === "") return [];
  const all = rows(corpora);
  const tokens = needle.split(" ").filter((token) => token !== "");
  if (tokens.length === 0) return [];
  const answers: CiteMatch[] = [];
  const take = (pool: Row[]) => {
    for (const row of pool) {
      if (!tokens.every((token) => row.hay.includes(token))) continue;
      if (answers.some((answer) => answer.kind === row.match.kind && answer.ref === row.match.ref))
        continue;
      answers.push(row.match);
      if (answers.length >= LIMIT) return;
    }
  };
  // A citation asked for by its own reference comes first, before any text
  // that merely mentions the same words.
  const direct = needle.match(/^(\d{1,3}):(\d{1,3})$|^((bukhari|muslim)\s*\d{1,6})$/u);
  if (direct) {
    const wanted = direct[3] !== undefined ? normalize(direct[3]) : needle;
    take(all.hadith.filter((row) => row.match.ref === wanted || row.hay.endsWith(` ${wanted}`)));
    take(direct[3] === undefined ? all.quran.filter((row) => row.match.ref === needle) : []);
  }
  if (answers.length < LIMIT) take(all.quran);
  if (answers.length < LIMIT) take(all.hadith);
  return answers.slice(0, LIMIT);
}
