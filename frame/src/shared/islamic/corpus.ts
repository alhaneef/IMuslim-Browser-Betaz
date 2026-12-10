/** The bundled corpora: the Qur'an, the two Sahih collections and Hisn
 *  Muslim, shipped with the app as data files and verified before use. A
 *  corpus file is fetched from the app's own origin, its sha256 is compared
 *  against the bundled integrity manifest, and a mismatch or malformed
 *  schema fails closed — the app never renders unverified sacred text
 *  (PRODUCT-SPECS 5 and 6). */

import adhkarUrl from "./data/adhkar.json?url";
import bukhariUrl from "./data/hadith-bukhari.json?url";
import integrityUrl from "./data/integrity.json?url";
import muslimUrl from "./data/hadith-muslim.json?url";
import quranUrl from "./data/quran.json?url";
import type { AdhkarText, HadithText, QuranText } from "./daily";

/** The pinned public directory the adhkar recitation audio streams from,
 *  verified in the data manifest (docs/islamic/DATA-MANIFEST.md). Text
 *  never comes from here; only the freely distributed recitation files. */
export const ADHKAR_AUDIO_BASE = "https://cdn.jsdelivr.net/gh/rn0x/Adhkar-json@main/audio";

export type IntegrityManifest = { v: number; sha256: Record<string, string> };

const hex = (bytes: ArrayBuffer): string => {
  const view = new Uint8Array(bytes);
  let out = "";
  for (const byte of view) out += byte.toString(16).padStart(2, "0");
  return out;
};

async function digestOf(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`corpus fetch failed: ${response.status}`);
  return hex(await crypto.subtle.digest("SHA-256", await response.arrayBuffer()));
}

async function loadVerified<T>(
  url: string,
  file: string,
  validate: (value: unknown) => T,
): Promise<T> {
  const integrity = await loadIntegrity();
  const expected = integrity.sha256[file];
  if (!expected) throw new Error(`integrity manifest has no entry for ${file}`);
  const [digest, body] = await Promise.all([digestOf(url), fetch(url).then((r) => r.text())]);
  if (digest !== expected) throw new Error(`integrity mismatch for ${file}`);
  return validate(JSON.parse(body));
}

let integrityPromise: Promise<IntegrityManifest> | null = null;

/** The bundled integrity manifest, read once and shared by every corpus and
 *  the recitation audio, which verifies its files against the same record. */
export function loadIntegrity(): Promise<IntegrityManifest> {
  integrityPromise ??= fetch(integrityUrl).then(async (response) => {
    if (!response.ok) throw new Error(`integrity fetch failed: ${response.status}`);
    const value = (await response.json()) as unknown;
    return validateIntegrity(value);
  });
  return integrityPromise;
}

export function validateIntegrity(value: unknown): IntegrityManifest {
  if (typeof value !== "object" || value === null)
    throw new Error("integrity manifest is not an object");
  const { v, sha256 } = value as Record<string, unknown>;
  if (v !== 1) throw new Error("integrity manifest version unsupported");
  if (typeof sha256 !== "object" || sha256 === null)
    throw new Error("integrity manifest has no digest map");
  for (const [file, digest] of Object.entries(sha256)) {
    if (!/^[0-9a-f]{64}$/.test(digest)) throw new Error(`integrity digest malformed for ${file}`);
  }
  return value as IntegrityManifest;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

export function validateQuran(value: unknown): QuranText {
  if (!isRecord(value)) throw new Error("quran corpus is not an object");
  const surahs = value["surahs"];
  if (!Array.isArray(surahs) || surahs.length !== 114)
    throw new Error("quran corpus is not 114 surahs");
  let ayat = 0;
  for (const surah of surahs) {
    if (!isRecord(surah)) throw new Error("surah is not an object");
    if (typeof surah["n"] !== "number" || typeof surah["name"] !== "string") {
      throw new Error("surah fields missing");
    }
    if (!Array.isArray(surah["ayahs"]) || surah["ayahs"].length === 0) {
      throw new Error("surah has no ayat");
    }
    for (const ayah of surah["ayahs"] as unknown[]) {
      if (!Array.isArray(ayah) || ayah.length !== 5 || typeof ayah[1] !== "string" || !ayah[1]) {
        throw new Error("ayah row malformed");
      }
      ayat += 1;
    }
  }
  if (ayat !== 6236) throw new Error(`quran corpus has ${ayat} ayat, not 6236`);
  return value as unknown as QuranText;
}

function makeHadithValidator(col: string) {
  return (value: unknown): HadithText => {
    if (!isRecord(value)) throw new Error(`${col} corpus is not an object`);
    if (value["col"] !== col) throw new Error(`${col} corpus carries the wrong collection`);
    const hadiths = value["hadiths"];
    if (!Array.isArray(hadiths) || hadiths.length === 0) throw new Error(`${col} corpus is empty`);
    for (const row of hadiths as unknown[]) {
      if (!Array.isArray(row) || row.length !== 5 || typeof row[3] !== "string" || !row[3]) {
        throw new Error(`${col} hadith row malformed`);
      }
    }
    return value as unknown as HadithText;
  };
}

export function validateAdhkar(value: unknown): AdhkarText {
  if (!isRecord(value)) throw new Error("adhkar corpus is not an object");
  const categories = value["categories"];
  if (!Array.isArray(categories) || categories.length === 0)
    throw new Error("adhkar corpus is empty");
  let entries = 0;
  for (const category of categories) {
    if (!isRecord(category) || typeof category["name"] !== "string") {
      throw new Error("adhkar category malformed");
    }
    if (!Array.isArray(category["entries"])) throw new Error("adhkar category has no entries");
    for (const entry of category["entries"] as unknown[]) {
      if (
        !Array.isArray(entry) ||
        entry.length !== 4 ||
        typeof entry[1] !== "string" ||
        !entry[1]
      ) {
        throw new Error("adhkar entry malformed");
      }
      entries += 1;
    }
  }
  if (entries === 0) throw new Error("adhkar corpus has no entries");
  return value as unknown as AdhkarText;
}

const validators: Record<string, (value: unknown) => QuranText | HadithText | AdhkarText> = {
  "quran.json": validateQuran,
  "hadith-bukhari.json": makeHadithValidator("bukhari"),
  "hadith-muslim.json": makeHadithValidator("muslim"),
  "adhkar.json": validateAdhkar,
};

type CorpusFile = "quran.json" | "hadith-bukhari.json" | "hadith-muslim.json" | "adhkar.json";

type CorpusText = QuranText | HadithText | AdhkarText;

const loaded: Partial<Record<string, Promise<CorpusText>>> = {};

async function corpus(file: CorpusFile, url: string): Promise<CorpusText> {
  const validator = validators[file];
  if (!validator) throw new Error(`no validator for ${file}`);
  const pending = loaded[file] ?? loadVerified(url, file, validator);
  loaded[file] = pending;
  return pending;
}

export function loadQuran(): Promise<QuranText> {
  return corpus("quran.json", quranUrl) as Promise<QuranText>;
}

export function loadHadith(col: "bukhari" | "muslim"): Promise<HadithText> {
  return col === "bukhari"
    ? (corpus("hadith-bukhari.json", bukhariUrl) as Promise<HadithText>)
    : (corpus("hadith-muslim.json", muslimUrl) as Promise<HadithText>);
}

export function loadAdhkar(): Promise<AdhkarText> {
  return corpus("adhkar.json", adhkarUrl) as Promise<AdhkarText>;
}

/** The public URL of an adhkar entry's recitation, or null when the entry
 *  carries no audio path. The path comes from the corpus itself. */
export function adhkarAudioUrl(entryAudio: string): string | null {
  if (!entryAudio) return null;
  const file = entryAudio.split("/").pop();
  return file ? `${ADHKAR_AUDIO_BASE}/${encodeURIComponent(file)}` : null;
}
