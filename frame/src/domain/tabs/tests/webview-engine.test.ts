import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ItemsState } from "$shared/ipc/bindings";
import { nativeEventNames } from "$shared/ipc/native-events";
import * as engine from "../webview-engine";

/**
 * The WebView engine runs without the native surface, so its tests run
 * without one too: the snapshots it publishes are read the way the
 * projection model reads them, off the scoped DOM event it dispatches.
 * Each test boots the graph afresh with `start()`, so the module's state
 * between tests is only the counters, which never go backwards.
 */

const seen: ItemsState[] = [];

function latest(): ItemsState {
  const last = seen.at(-1);
  if (!last) throw new Error("the engine published nothing");
  return last;
}

function tabOf(state: ItemsState, id: string) {
  const tab = state.tabs.find((candidate) => candidate.id === id);
  if (!tab) throw new Error(`no tab ${id} in the projection`);
  return tab;
}

beforeEach(() => {
  // The unit environment has no window; the engine's projection event has
  // somewhere to land here, exactly as it lands in the WebView.
  vi.stubGlobal("window", new EventTarget());
  window.addEventListener(nativeEventNames.itemsChanged, (event) => {
    if (event instanceof CustomEvent) seen.push(event.detail as ItemsState);
  });
});

afterEach(() => {
  seen.length = 0;
  vi.unstubAllGlobals();
});

describe("the WebView engine's local tab graph", () => {
  it("boots with one real blank tab as the active tab of one space", () => {
    engine.start();
    const state = latest();
    expect(state.tabs).toHaveLength(1);
    expect(state.active).toBe(state.tabs[0]!.id);
    expect(state.profile).not.toBeNull();
    expect(state.spaces).toHaveLength(1);
    expect(state.active_space_id).toBe(state.spaces[0]!.id);
    expect(state.nodes).toEqual([
      {
        id: state.tabs[0]!.id,
        parent_id: null,
        section: "today",
        kind: { type: "tab", tab_id: state.tabs[0]!.id },
      },
    ]);
    const tab = state.tabs[0]!;
    expect(tab.url).toBeNull();
    expect(tab.content ?? "web").toBe("web");
    expect(tab.loading).toBe(false);
    expect(tab.failure ?? null).toBeNull();
    expect(tab.can_go_back).toBe(false);
    expect(tab.can_go_forward).toBe(false);
  });

  it("publishes strictly newer snapshots than the one before", () => {
    engine.start();
    const first = latest();
    engine.navigate(first.tabs[0]!.id, "example.com");
    expect(latest().projection_revision > first.projection_revision).toBe(true);
  });

  it("loads a bare host into the tab and commits it", () => {
    engine.start();
    const id = latest().tabs[0]!.id;
    engine.navigate(id, "example.com");
    const loading = tabOf(latest(), id);
    expect(loading.url).toBe("https://example.com/");
    expect(loading.loading).toBe(true);
    expect(loading.title).toBe("example.com");
    engine.committed(id);
    const committed = tabOf(latest(), id);
    expect(committed.loading).toBe(false);
    expect(committed.can_go_back).toBe(false);
    expect(committed.can_go_forward).toBe(false);
  });

  it("sends bare terms through the chosen search engine", () => {
    engine.start();
    const id = latest().tabs[0]!.id;
    engine.navigate(id, "quran 36");
    const tab = tabOf(latest(), id);
    expect(tab.url).toBe("https://duckduckgo.com/?q=quran%2036");
    expect(tab.loading).toBe(true);
  });

  it("names what it refused and keeps the page behind it", () => {
    engine.start();
    const id = latest().tabs[0]!.id;
    engine.navigate(id, "example.com");
    engine.committed(id);
    engine.navigate(id, "mailto:salam@example.com");
    const tab = tabOf(latest(), id);
    expect(tab.failure?.reason).toBe("other");
    expect(tab.failure?.covers_page).toBe(true);
    expect(tab.url).toBe("https://example.com/");
    expect(tab.loading).toBe(false);
  });

  it("steps back and forward through the addresses it was given", () => {
    engine.start();
    const id = latest().tabs[0]!.id;
    engine.navigate(id, "example.com");
    engine.committed(id);
    const firstToken = engine.viewToken(id);
    engine.navigate(id, "https://example.org/");
    engine.committed(id);
    expect(engine.viewToken(id)).toBeGreaterThan(firstToken);
    engine.back(id);
    const behind = tabOf(latest(), id);
    expect(behind.url).toBe("https://example.com/");
    expect(behind.can_go_back).toBe(false);
    expect(behind.can_go_forward).toBe(true);
    engine.forward(id);
    expect(tabOf(latest(), id).url).toBe("https://example.org/");
  });

  it("reloads the page it shows", () => {
    engine.start();
    const id = latest().tabs[0]!.id;
    engine.navigate(id, "example.com");
    engine.committed(id);
    const token = engine.viewToken(id);
    engine.reload(id);
    const tab = tabOf(latest(), id);
    expect(tab.loading).toBe(true);
    expect(engine.viewToken(id)).toBeGreaterThan(token);
    engine.committed(id);
    expect(tabOf(latest(), id).loading).toBe(false);
  });

  it("returns a tab to its blank surface on about:blank", () => {
    engine.start();
    const id = latest().tabs[0]!.id;
    engine.navigate(id, "example.com");
    engine.navigate(id, "about:blank");
    const tab = tabOf(latest(), id);
    expect(tab.url).toBeNull();
    expect(tab.loading).toBe(false);
    expect(tab.failure ?? null).toBeNull();
  });

  it("opens a tab after the last one and makes it the active tab", () => {
    engine.start();
    const first = latest().tabs[0]!.id;
    const second = engine.open();
    expect(latest().active).toBe(second);
    expect(latest().tabs).toHaveLength(2);
    engine.activate(first);
    expect(latest().active).toBe(first);
  });

  it("activates the neighbour when the active tab closes, and keeps a blank tab last", () => {
    engine.start();
    const first = latest().tabs[0]!.id;
    const second = engine.open();
    engine.navigate(second, "example.com");
    engine.activate(second);
    engine.close(second);
    expect(latest().active).toBe(first);
    engine.close(first);
    const state = latest();
    expect(state.tabs).toHaveLength(1);
    expect(state.tabs[0]!.url).toBeNull();
    expect(state.active).toBe(state.tabs[0]!.id);
  });

  it("shares the search URL the new tab's own row resolves", () => {
    expect(engine.searchUrl("adhkar")).toBe("https://duckduckgo.com/?q=adhkar");
  });
});
