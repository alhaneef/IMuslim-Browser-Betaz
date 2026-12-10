import type { ItemsState, ProfileView, SpaceView, TabFailure, TabView } from "$shared/ipc/bindings";
import { nativeEventNames } from "$shared/ipc/native-events";
import { preferences } from "$domain/preferences";
import { mode_browse } from "$shared/i18n/messages/mode_browse.js";
import {
  resolveNavigation,
  searchUrlFor,
  type SearchEngineName,
  type SearchInput,
} from "./resolve-navigation";

/**
 * The WebView engine: the tab graph, kept locally.
 *
 * A plain WebView host (the Android wrapper serving the frame) has no native
 * engine surface, so every tab command would reject and the chrome would sit
 * on an empty projection forever. This module owns the graph instead: one
 * profile, one space, real tabs with a real blank tab, and navigation that
 * resolves addresses and searches the way the address bar expects. It emits
 * the same projection snapshots the native engine emits — through the same
 * scoped DOM events — so the projection model, the sidebar tree and the new
 * tab surface all read one authority, exactly as on the desktop.
 *
 * What it honestly cannot do is listed in the stage's own notice: pages run
 * in a sandboxed frame, the address follows what is typed into the chrome,
 * and a link followed inside a page cannot be read back out of the frame.
 */

type LocalTab = {
  id: string;
  title: string;
  /** Committed addresses, `at` marking the one shown. An empty history is
   *  the blank tab, whose surface is the new tab dashboard. */
  history: string[];
  at: number;
  loading: boolean;
  failure: TabFailure | null;
};

let serial = 0;
/** Projection revisions continue across restarts: the admission model in
 *  `tabs.svelte` outlives a `dispose()`, so a restarted engine must still
 *  publish strictly newer snapshots than the last one it published. */
let revision = 0;
let tabs: LocalTab[] = [];
let active: string | null = null;
/** Bumped whenever a tab's frame must load again: a navigation, a reload, a
 *  step back or forward. The stage keys each frame on it. */
const viewTokens = new Map<string, number>();

const profile: ProfileView = { id: "webview-local", name: "Zephium", kind: "default" };
const space: SpaceView = {
  id: "webview-space",
  // The one message the engine names anything with, taken from its own
  // module: the whole translated set is far more than this graph needs.
  name: mode_browse(),
  icon: null,
  color: 0,
  theme: null,
  tabs: 0,
  previews: [],
};

const revisionHex = () => (++revision).toString(16).padStart(32, "0");

function hostOf(url: string): string {
  try {
    return new URL(url).host || url;
  } catch {
    return url;
  }
}

function searchInput(): SearchInput {
  return {
    engine: preferences.value("search.engine") as SearchEngineName,
    customUrl: preferences.value("search.custom-url"),
  };
}

function blankTab(): LocalTab {
  serial += 1;
  return { id: `local-${serial}`, title: "", history: [], at: 0, loading: false, failure: null };
}

const find = (id: string) => tabs.find((tab) => tab.id === id);
const bump = (id: string) => viewTokens.set(id, (viewTokens.get(id) ?? 0) + 1);

function tabView(tab: LocalTab): TabView {
  const url = tab.history[tab.at] ?? null;
  return {
    id: tab.id,
    projection_revision: revisionHex(),
    title: tab.title,
    url,
    content: "web",
    loading: tab.loading,
    failure: tab.failure,
    can_go_back: tab.at > 0,
    can_go_forward: tab.at < tab.history.length - 1,
    icon: null,
  };
}

/** The one projection event the native engine emits for graph changes; the
 *  scoped listener in `tabs.svelte` admits it through the same model. */
function emit() {
  space.tabs = tabs.length;
  const snapshot: ItemsState = {
    projection_revision: revisionHex(),
    profile,
    spaces: [space],
    active_space_id: space.id,
    nodes: tabs.map((tab) => ({
      id: tab.id,
      parent_id: null,
      section: "today" as const,
      kind: { type: "tab" as const, tab_id: tab.id },
    })),
    tabs: tabs.map(tabView),
    active,
    split_group: null,
  };
  window.dispatchEvent(new CustomEvent(nativeEventNames.itemsChanged, { detail: snapshot }));
}

/** Boots the local graph with a real blank tab and publishes it. Callers
 *  must have installed the projection listeners first, exactly as native
 *  bootstrap expects. */
export function start() {
  tabs = [blankTab()];
  active = tabs[0]!.id;
  emit();
}

/** Opens a blank tab after the last one and makes it the active tab. */
export function open(): string {
  const tab = blankTab();
  tabs.push(tab);
  active = tab.id;
  emit();
  return tab.id;
}

export function activate(id: string) {
  if (!find(id) || active === id) return;
  active = id;
  emit();
}

export function close(id: string) {
  const at = tabs.findIndex((tab) => tab.id === id);
  if (at === -1) return;
  tabs = tabs.filter((tab) => tab.id !== id);
  viewTokens.delete(id);
  if (active === id) active = tabs[Math.min(at, tabs.length - 1)]?.id ?? null;
  // Closing the last tab leaves a blank tab in its place, as the engine does.
  if (tabs.length === 0) {
    const tab = blankTab();
    tabs.push(tab);
    active = tab.id;
  }
  emit();
}

/** Sends one address line to its target: a page into the frame, a bare term
 *  through the chosen search engine, and anything the local view cannot open
 *  into a failure the pane explains. */
export function navigate(id: string, input: string) {
  const tab = find(id);
  if (!tab) return;
  const target = resolveNavigation(input, searchInput());
  tab.failure = null;
  if (target.kind === "refused") {
    tab.loading = false;
    // A page still shown stays shown; the failure stands over it.
    tab.failure = { url: target.input, reason: "other", covers_page: tab.history.length > 0 };
    emit();
    return;
  }
  if (target.kind === "web" && target.url === "") {
    // about:blank returns the tab to its own blank surface.
    tab.history = [];
    tab.at = 0;
    tab.loading = false;
    tab.title = "";
    emit();
    return;
  }
  const url = target.kind === "search" ? target.url : target.url;
  tab.history = [...tab.history.slice(0, tab.at + 1), url];
  tab.at = tab.history.length - 1;
  tab.loading = true;
  tab.title = hostOf(url);
  bump(id);
  emit();
}

export function reload(id: string) {
  const tab = find(id);
  if (!tab || tab.history.length === 0) return;
  tab.loading = true;
  bump(id);
  emit();
}

export function back(id: string) {
  const tab = find(id);
  if (!tab || tab.at <= 0) return;
  tab.at -= 1;
  tab.loading = true;
  tab.title = hostOf(tab.history[tab.at] ?? "");
  bump(id);
  emit();
}

export function forward(id: string) {
  const tab = find(id);
  if (!tab || tab.at >= tab.history.length - 1) return;
  tab.at += 1;
  tab.loading = true;
  tab.title = hostOf(tab.history[tab.at] ?? "");
  bump(id);
  emit();
}

/** The frame's load event landed: the navigation is no longer pending. */
export function committed(id: string) {
  const tab = find(id);
  if (!tab || !tab.loading) return;
  tab.loading = false;
  emit();
}

/** What the stage keys one tab's frame on, so a reload or a step in history
 *  remounts it even when the address itself did not change. */
export function viewToken(id: string): number {
  return viewTokens.get(id) ?? 0;
}

/** The search URL a bare term becomes, shared with the new tab search, whose
 *  rows would otherwise exist only on native's answer. */
export const searchUrl = (query: string) => searchUrlFor(query, searchInput());
