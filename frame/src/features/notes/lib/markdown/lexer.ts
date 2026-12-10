import { Marked, type Token, type TokenizerExtension } from "marked";

/** `[[target]]` and `[[target|alias]]`, as Obsidian and most Markdown note
 *  tools write links between notes. */
const wikiLink: TokenizerExtension = {
  name: "wikiLink",
  level: "inline",
  start: (source) => source.indexOf("[["),
  tokenizer(source) {
    const match = /^\[\[([^[\]\n|]+?)(?:\|([^[\]\n]+?))?\]\]/u.exec(source);
    if (!match) return undefined;
    return {
      type: "wikiLink",
      raw: match[0],
      target: match[1]!.trim(),
      alias: match[2]?.trim() ?? null,
    };
  },
};

/** Footnote references and definitions are kept verbatim; without these the
 *  lexer would read `[^1]` as a reference link. */
const footnoteReference: TokenizerExtension = {
  name: "footnoteReference",
  level: "inline",
  start: (source) => source.indexOf("[^"),
  tokenizer(source) {
    const match = /^\[\^[^\]\s]+\]/u.exec(source);
    return match ? { type: "footnoteReference", raw: match[0] } : undefined;
  },
};

const footnoteDefinition: TokenizerExtension = {
  name: "footnoteDefinition",
  level: "block",
  start: (source) => source.search(/^\[\^/mu),
  tokenizer(source) {
    const match = /^\[\^[^\]\s]+\]:[^\n]*(?:\n(?:[ \t]+[^\n]*|(?=\n[ \t]+\S)))*\n*/u.exec(source);
    return match ? { type: "footnoteDefinition", raw: match[0] } : undefined;
  },
};

/** `@quran 2:255 | English | Arabic` and
 *  `@hadith bukhari 123 | English | Arabic`: a cited reference block, one
 *  line, written by the editor's own picker and readable by hand. */
const reference: TokenizerExtension = {
  name: "reference",
  level: "block",
  start: (source) => source.search(/^@/mu),
  tokenizer(source) {
    const line =
      /^(?:@quran[ \t]+(\d{1,3}):(\d{1,3})|@hadith[ \t]+(bukhari|muslim)[ \t]+(\d{1,6}))([^\n]*)/u.exec(
        source,
      );
    if (!line) return undefined;
    // The citation's words follow as ` | English | Arabic`; each part is
    // kept whole, and one line is all a citation needs.
    const body = /^\|[ \t]*([^|\n]*)\|[ \t]*([^|\n]*)/u.exec(line[5] ?? "");
    const consumed = line[0] + (/^\r?\n/u.test(source.slice(line[0].length)) ? "\n" : "");
    return {
      type: "reference",
      raw: consumed,
      kind: line[1] !== undefined ? "quran" : "hadith",
      ref: line[1] !== undefined ? `${line[1]}:${line[2]}` : `${line[3]} ${line[4]}`,
      translation: (body?.[1] ?? "").trim(),
      arabic: (body?.[2] ?? "").trim(),
    };
  },
};

const marked = new Marked({
  gfm: true,
  extensions: [reference, wikiLink, footnoteReference, footnoteDefinition],
});

export function lex(source: string): Token[] {
  return marked.lexer(source);
}
