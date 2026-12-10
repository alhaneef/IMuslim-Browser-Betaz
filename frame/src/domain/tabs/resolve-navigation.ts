/**
 * Where a line typed into the address field goes, when the native engine is
 * not there to ask. The desktop's engine owns this decision; the WebView
 * fallback needs the same behaviour locally, so it lives here as a pure
 * function the tests can pin down.
 *
 * The rules follow what a browser address bar does: a line with a scheme the
 * local view can render goes straight there, a bare host goes to its site,
 * and anything else is a search.
 */

export type SearchEngineName = "google" | "duckduckgo" | "bing" | "brave" | "custom";

export type SearchInput = {
  engine: SearchEngineName;
  /** The custom engine's template, with `{searchTerms}` where the query goes. */
  customUrl: string;
};

export type NavigationTarget =
  /** A page the sandboxed frame can show; `about:blank` is the blank tab. */
  | { kind: "web"; url: string }
  /** A bare term, sent through the chosen search engine. */
  | { kind: "search"; url: string; query: string }
  /** Something the local view cannot open; the pane says so instead of
   *  failing silently. */
  | { kind: "refused"; input: string };

const SCHEME = /^([a-zA-Z][a-zA-Z0-9+.-]*):(.*)$/u;
/** A host label run with a real top-level domain: letters or digits and
 *  hyphens, any script, at least two letters at the end. */
const HOST_LIKE = /^[\p{L}\p{N}][\p{L}\p{N}.-]*\.\p{L}{2,}$/u;
const IPV4 = /^\d{1,3}(?:\.\d{1,3}){3}$/u;
const LOCAL_HOST = /^(?:localhost|127(?:\.\d{1,3}){3}|\[::1\]|::1)$/iu;
/** Only host characters: one space means words to search, not a host. */
const HOST_PORT = /^[^\s/]+(?::\d{1,5})?(?:\/.*)?$/u;

const ENGINE_QUERY: Record<Exclude<SearchEngineName, "custom">, string> = {
  google: "https://www.google.com/search?q=",
  duckduckgo: "https://duckduckgo.com/?q=",
  bing: "https://www.bing.com/search?q=",
  brave: "https://search.brave.com/search?q=",
};

/** The engine's search URL for one term, from the chosen engine's template. */
export function searchUrlFor(query: string, search: SearchInput): string {
  const term = encodeURIComponent(query);
  if (search.engine === "custom") {
    const template = search.customUrl.trim();
    // A template without the placeholder gets the term appended, so a
    // pasted plain "https://example.com/search" still works.
    if (/^https?:\/\//i.test(template))
      return template.includes("{searchTerms}")
        ? template.replace("{searchTerms}", term)
        : `${template}${template.includes("?") ? "&" : "?"}q=${term}`;
  }
  const base = ENGINE_QUERY[search.engine === "custom" ? "duckduckgo" : search.engine];
  return `${base}${term}`;
}

/** One host token, before any path, without a port. */
function hostToken(input: string): string {
  const token = input.split("/")[0] ?? "";
  return token.split(":")[0] ?? "";
}

function looksLikeHost(input: string): boolean {
  const token = input.split("/")[0] ?? "";
  const host = hostToken(input);
  if (!HOST_PORT.test(token)) return false;
  if (LOCAL_HOST.test(host) || IPV4.test(host)) return true;
  return HOST_LIKE.test(host);
}

/** One host token, before any path, with or without a port. */
const HOST_WITH_PORT = /^[\p{L}\p{N}][\p{L}\p{N}.-]*:\d{1,5}(?:\/|$)/u;

export function resolveNavigation(raw: string, search: SearchInput): NavigationTarget {
  const input = raw.trim();
  if (!input) return { kind: "refused", input: raw };

  // A colon followed by digits is a port on a host, never a scheme:
  // "localhost:3000/app" is a service, not an unknown protocol.
  const scheme = HOST_WITH_PORT.test(input) ? null : SCHEME.exec(input);
  if (scheme) {
    const name = scheme[1]?.toLowerCase() ?? "";
    if (name === "http" || name === "https") {
      // The URL constructor is the authority on what a usable address is;
      // a scheme with no usable host behind it is a search, not an error.
      try {
        const url = new URL(input);
        if (url.host) return { kind: "web", url: url.toString() };
      } catch {
        /* Fall through to the search below. */
      }
      return { kind: "search", url: searchUrlFor(input, search), query: input };
    }
    // The blank tab is its own surface: the engine resets the tab to it.
    if (name === "about" && scheme[2] === "blank") return { kind: "web", url: "" };
    // mailto:, tel:, file:, extension pages: the sandboxed frame has no
    // handler for any of them, and saying so beats doing nothing.
    return { kind: "refused", input };
  }

  if (looksLikeHost(input)) {
    const url = `${LOCAL_HOST.test(hostToken(input)) ? "http" : "https"}://${input}`;
    try {
      return { kind: "web", url: new URL(url).toString() };
    } catch {
      return { kind: "search", url: searchUrlFor(input, search), query: input };
    }
  }
  return { kind: "search", url: searchUrlFor(input, search), query: input };
}
