/** The Islamic app surfaces the new tab can open. A single list, so the
 *  shell, the dashboard's actions and the page's own state agree on it. */

export type IslamicKind = "quran" | "hadith" | "adhkar" | "solah" | "calendar" | "noor";

export const ISLAMIC_KINDS: readonly IslamicKind[] = [
  "quran",
  "hadith",
  "adhkar",
  "solah",
  "calendar",
];

export function islamicKind(value: string): IslamicKind | null {
  return ISLAMIC_KINDS.find((kind) => kind === value) ?? null;
}
