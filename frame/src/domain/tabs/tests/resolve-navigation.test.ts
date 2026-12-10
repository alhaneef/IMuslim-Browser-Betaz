import { describe, expect, it } from "vitest";
import { resolveNavigation, searchUrlFor } from "../resolve-navigation";

const DUCK = { engine: "duckduckgo", customUrl: "" } as const;

describe("resolving a line typed into the address field", () => {
  it("sends a bare host to its site over https", () => {
    expect(resolveNavigation("example.com", DUCK)).toEqual({
      kind: "web",
      url: "https://example.com/",
    });
  });

  it("keeps a typed path and query on a bare host", () => {
    expect(resolveNavigation("example.com/quran?q=36", DUCK)).toEqual({
      kind: "web",
      url: "https://example.com/quran?q=36",
    });
  });

  it("keeps the scheme of a full address", () => {
    expect(resolveNavigation("https://example.com/a?b=1", DUCK)).toEqual({
      kind: "web",
      url: "https://example.com/a?b=1",
    });
  });

  it("reaches a loopback service over http", () => {
    expect(resolveNavigation("localhost:3000/app", DUCK)).toEqual({
      kind: "web",
      url: "http://localhost:3000/app",
    });
    expect(resolveNavigation("127.0.0.1:8080", DUCK)).toEqual({
      kind: "web",
      url: "http://127.0.0.1:8080/",
    });
  });

  it("reaches an address in any script", () => {
    // The URL constructor names the host in punycode; the site is the same.
    expect(resolveNavigation("münchen.de", DUCK)).toEqual({
      kind: "web",
      url: "https://xn--mnchen-3ya.de/",
    });
  });

  it("searches for bare words", () => {
    const target = resolveNavigation("quran 36", DUCK);
    expect(target).toEqual({
      kind: "search",
      url: "https://duckduckgo.com/?q=quran%2036",
      query: "quran 36",
    });
  });

  it("searches a single word with no host shape", () => {
    expect(resolveNavigation("al-fatiha", DUCK)).toEqual({
      kind: "search",
      url: "https://duckduckgo.com/?q=al-fatiha",
      query: "al-fatiha",
    });
  });

  it("searches a scheme it cannot render instead of refusing it", () => {
    // "http:" without a host reads as words to search, not an error.
    expect(resolveNavigation("http://", DUCK)).toEqual({
      kind: "search",
      url: "https://duckduckgo.com/?q=http%3A%2F%2F",
      query: "http://",
    });
  });

  it("refuses what the sandboxed frame has no handler for", () => {
    expect(resolveNavigation("mailto:salam@example.com", DUCK)).toEqual({
      kind: "refused",
      input: "mailto:salam@example.com",
    });
    expect(resolveNavigation("javascript:alert(1)", DUCK)).toEqual({
      kind: "refused",
      input: "javascript:alert(1)",
    });
    expect(resolveNavigation("ftp://files.example.com", DUCK)).toEqual({
      kind: "refused",
      input: "ftp://files.example.com",
    });
  });

  it("returns the blank tab to its own surface", () => {
    expect(resolveNavigation("about:blank", DUCK)).toEqual({ kind: "web", url: "" });
  });

  it("refuses an empty line", () => {
    expect(resolveNavigation("   ", DUCK)).toEqual({ kind: "refused", input: "   " });
  });
});

describe("the search engine templates", () => {
  it("encodes the term for each engine", () => {
    expect(searchUrlFor("a b", { engine: "google", customUrl: "" })).toBe(
      "https://www.google.com/search?q=a%20b",
    );
    expect(searchUrlFor("a b", { engine: "bing", customUrl: "" })).toBe(
      "https://www.bing.com/search?q=a%20b",
    );
    expect(searchUrlFor("a b", { engine: "brave", customUrl: "" })).toBe(
      "https://search.brave.com/search?q=a%20b",
    );
  });

  it("fills the custom engine's own placeholder", () => {
    expect(
      searchUrlFor("cats", {
        engine: "custom",
        customUrl: "https://s.example/find?q={searchTerms}",
      }),
    ).toBe("https://s.example/find?q=cats");
  });

  it("appends the term to a custom template without a placeholder", () => {
    expect(searchUrlFor("cats", { engine: "custom", customUrl: "https://s.example/find" })).toBe(
      "https://s.example/find?q=cats",
    );
    expect(
      searchUrlFor("cats", { engine: "custom", customUrl: "https://s.example/find?x=1" }),
    ).toBe("https://s.example/find?x=1&q=cats");
  });

  it("falls back to the default engine when the custom template is unusable", () => {
    expect(searchUrlFor("cats", { engine: "custom", customUrl: "not a template" })).toBe(
      "https://duckduckgo.com/?q=cats",
    );
  });
});
