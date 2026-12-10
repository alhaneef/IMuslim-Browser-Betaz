/** The bundled recitation: per-ayah recordings shipped with the app, played
 *  only after the bytes on disk match the sha256 the integrity manifest
 *  carries — the same fail-closed rule the corpora keep, because recited
 *  Qur'an is never rendered from an unverified source (PRODUCT-SPECS 5 and
 *  6). The bundle starts with Surah al-Fatihah; later surahs join the same
 *  manifest. */

import { loadIntegrity } from "./corpus";
import audio001001 from "./data/audio/001001.mp3?url";
import audio001002 from "./data/audio/001002.mp3?url";
import audio001003 from "./data/audio/001003.mp3?url";
import audio001004 from "./data/audio/001004.mp3?url";
import audio001005 from "./data/audio/001005.mp3?url";
import audio001006 from "./data/audio/001006.mp3?url";
import audio001007 from "./data/audio/001007.mp3?url";

/** One bundled recording: the ayah it recites, the integrity manifest key
 *  its file answers to, and the bundled asset URL the build wrote. */
export type RecitationTrack = {
  surah: number;
  ayah: number;
  /** The integrity manifest key, `audio/001001.mp3`. */
  file: string;
  /** The bundled asset URL, from the build itself. */
  url: string;
};

/** Who recites, and from where: recorded in the product, not guessed at. */
export const RECITATION_ATTRIBUTION = {
  reciter: "Mishary Rashid al-Afasy",
  source: "everyayah.com",
  bitrate: "128 kbps",
} as const;

/** The recordings the bundle carries, keyed `surah:ayah`. */
const SOURCES: Readonly<Record<string, string>> = {
  "1:1": audio001001,
  "1:2": audio001002,
  "1:3": audio001003,
  "1:4": audio001004,
  "1:5": audio001005,
  "1:6": audio001006,
  "1:7": audio001007,
};

/** Every bundled track, in reading order. */
export const BUNDLED_RECITATION: readonly RecitationTrack[] = Object.entries(SOURCES).map(
  ([key, url]) => {
    const [surahText, ayahText] = key.split(":");
    const surah = Number(surahText!);
    const ayah = Number(ayahText!);
    return { surah, ayah, file: `audio/00${surah}${String(ayah).padStart(3, "0")}.mp3`, url };
  },
);

/** The Basmalah itself: the bundle's first recording, the first ayah of the
 *  first surah, offered by name where the words stand alone. */
export const BISMILLAH_TRACK: RecitationTrack = BUNDLED_RECITATION[0]!;

/** The bundled recording of one ayah, or null when the bundle carries none.
 *  A null is an honest answer, not a failure: most of the Qur'an is not in
 *  the bundle yet. */
export function bundledRecitationFor(surah: number, ayah: number): RecitationTrack | null {
  return SOURCES[`${surah}:${ayah}`] === undefined
    ? null
    : (BUNDLED_RECITATION.find((track) => track.surah === surah && track.ayah === ayah) ?? null);
}

const verified = new Map<string, Promise<ArrayBuffer>>();

function sha256(bytes: ArrayBuffer): Promise<string> {
  return crypto.subtle.digest("SHA-256", bytes).then((digest) => {
    const view = new Uint8Array(digest);
    let out = "";
    for (const byte of view) out += byte.toString(16).padStart(2, "0");
    return out;
  });
}

async function verify(track: RecitationTrack): Promise<ArrayBuffer> {
  const integrity = await loadIntegrity();
  const expected = integrity.sha256[track.file];
  if (!expected) throw new Error(`integrity manifest has no entry for ${track.file}`);
  const response = await fetch(track.url);
  if (!response.ok) throw new Error(`recitation fetch failed: ${response.status}`);
  const bytes = await response.arrayBuffer();
  if ((await sha256(bytes)) !== expected) throw new Error(`integrity mismatch for ${track.file}`);
  return bytes;
}

/** The verified bytes of a bundled recording. A file the manifest has no
 *  entry for, a failed read and a mismatched digest all fail closed: the
 *  player shows its unavailable notice and nothing is played. The result is
 *  remembered per file, so a repeated ayah verifies once. */
export function loadRecitation(track: RecitationTrack): Promise<ArrayBuffer> {
  const pending = verified.get(track.file);
  if (pending) return pending;
  const made = verify(track);
  verified.set(track.file, made);
  return made;
}

/** Lets go of the verified bytes, so a host putting the player away does not
 *  keep them cached underneath it. */
export function disposeRecitations(): void {
  verified.clear();
}
