/** Note tags: the reader's own organization over the notes. A tag belongs to
 *  a note by its id, and the whole map lives in the preferences store, so
 *  the chips are reactive wherever they are read and survive the session.
 *  Tags are words, not authority: a note keeps whatever the person called
 *  it, compared without case so no near-duplicates pile up. */

import { SvelteMap } from "svelte/reactivity";
import { preferences } from "$domain/preferences";

/** The store key the tags live under: one JSON map, note id to its tags. */
const KEY = "notes.tags";
const MAX_TAGS = 16;
const MAX_LENGTH = 40;

type TagMap = Record<string, string[]>;

function read(): TagMap {
  try {
    const raw = preferences.value(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== "object" || parsed === null) return {};
    const map: TagMap = {};
    for (const [id, tags] of Object.entries(parsed as Record<string, unknown>)) {
      if (!Array.isArray(tags)) continue;
      const kept = tags
        .filter((tag): tag is string => typeof tag === "string")
        .map(clean)
        .filter((tag) => tag !== "");
      if (kept.length > 0) map[id] = kept;
    }
    return map;
  } catch {
    return {};
  }
}

/** A tag is what was typed, tidied: trimmed, one line, never too long. */
function clean(tag: string): string {
  return tag.replace(/\s+/gu, " ").trim().slice(0, MAX_LENGTH);
}

const sameTag = (left: string, right: string): boolean =>
  left.toLowerCase() === right.toLowerCase();

/** The store is reactive, so every list below answers a change at once. */
const map = $derived(read());

async function write(next: TagMap): Promise<void> {
  const sorted: TagMap = {};
  for (const [id, tags] of Object.entries(next)) {
    if (tags.length === 0) continue;
    sorted[id] = [...tags].sort((left, right) => left.localeCompare(right));
  }
  try {
    await preferences.set(KEY, JSON.stringify(sorted));
  } catch {
    // An unwritable store keeps the tags as they were; the chips answer the
    // store, never an optimistic guess.
  }
}

/** Every tag across the notes, busiest first, each with the count of notes
 *  that carry it. */
export function allTags(): { tag: string; count: number }[] {
  const counts = new SvelteMap<string, number>();
  const spelled = new SvelteMap<string, string>();
  for (const tags of Object.values(map)) {
    for (const tag of tags) {
      const key = tag.toLowerCase();
      counts.set(key, (counts.get(key) ?? 0) + 1);
      if (!spelled.has(key)) spelled.set(key, tag);
    }
  }
  return [...counts.entries()]
    .map(([key, count]) => ({ tag: spelled.get(key) ?? key, count }))
    .sort((left, right) => right.count - left.count || left.tag.localeCompare(right.tag));
}

/** A note's own tags, as they are stored. */
export function tagsOf(id: string): string[] {
  return map[id] ?? [];
}

/** Whether one note carries a tag. */
export function hasTag(id: string, tag: string): boolean {
  const wanted = clean(tag).toLowerCase();
  if (wanted === "") return false;
  return (map[id] ?? []).some((kept) => kept.toLowerCase() === wanted);
}

/** Puts a tag on a note. A tag the note already carries under any spelling
 *  is left as it was, and nothing is written for an empty word. */
export async function addTag(id: string, tag: string): Promise<void> {
  const name = clean(tag);
  if (name === "") return;
  const kept = map[id] ?? [];
  if (kept.some((existing) => sameTag(existing, name))) return;
  const tags = [...kept, name].slice(-MAX_TAGS);
  await write({ ...map, [id]: tags });
}

/** Takes a tag off a note, whatever spelling it was stored under. */
export async function removeTag(id: string, tag: string): Promise<void> {
  const wanted = clean(tag).toLowerCase();
  if (wanted === "") return;
  const kept = map[id] ?? [];
  const tags = kept.filter((existing) => !sameTag(existing, wanted));
  if (tags.length === kept.length) return;
  await write({ ...map, [id]: tags });
}
