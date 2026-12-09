<script lang="ts">
  import type { Component } from "svelte";
  import * as m from "$shared/i18n/messages";
  import { formatHijriFirst } from "$shared/islamic/hijri";
  import type { IslamicKind } from "$features/newtab/lib/islamic-apps";

  type Tab = "home" | IslamicKind;
  let tab = $state<Tab>("home");
  let now = $state(new Date());

  // The Hijri line redraws with the minute, as the dashboard does.
  $effect(() => {
    const timer = window.setInterval(() => (now = new Date()), 30000);
    return () => window.clearInterval(timer);
  });

  const tabs: { id: Tab; label: string }[] = [
    { id: "home", label: m.islamic_dashboard() },
    { id: "quran", label: m.islamic_quran() },
    { id: "hadith", label: m.islamic_hadith() },
    { id: "adhkar", label: m.islamic_adhkar() },
    { id: "solah", label: m.islamic_solah() },
    { id: "calendar", label: m.islamic_calendar() },
    { id: "noor", label: m.islamic_noor() },
  ];

  function open(kind: string) {
    const found = tabs.find((entry) => entry.id === kind);
    if (found) tab = found.id;
  }

  // The surfaces arrive like the desktop page's do: drawn in when asked
  // for, so the shell's startup graph stays small.
  function load(which: Tab) {
    return (
      {
        home: () => import("$features/newtab/components/islamic/Dashboard.svelte"),
        quran: () => import("$features/newtab/components/islamic/QuranView.svelte"),
        hadith: () => import("$features/newtab/components/islamic/HadithView.svelte"),
        adhkar: () => import("$features/newtab/components/islamic/AdhkarView.svelte"),
        solah: () => import("$features/newtab/components/islamic/SolahView.svelte"),
        calendar: () => import("$features/newtab/components/islamic/CalendarView.svelte"),
        noor: () => import("$features/newtab/components/islamic/NoorView.svelte"),
      }[which]() ?? Promise.reject(new Error("no such surface"))
    );
  }
</script>

<div class="mobile">
  <header class="head">
    <h1>IMuslim Browser</h1>
    <p class="hijri">{formatHijriFirst(now)}</p>
  </header>
  <main class="body">
    {#await load(tab)}
      <p class="pending">{m.islamic_loading()}</p>
    {:then loaded}
      {@const View = loaded.default as Component<{ onopen?: (kind: string) => void }>}
      <View onopen={tab === "home" ? open : undefined} />
    {:catch}
      <p class="pending">{m.islamic_corpus_unavailable()}</p>
    {/await}
  </main>
  <nav class="tabs" aria-label={m.islamic_apps()}>
    {#each tabs as entry (entry.id)}
      <button
        type="button"
        class="tab"
        class:active={tab === entry.id}
        aria-current={tab === entry.id ? "page" : undefined}
        onclick={() => (tab = entry.id)}
      >
        {entry.label}
      </button>
    {/each}
  </nav>
</div>

<style>
  .mobile {
    display: grid;
    grid-template-rows: auto 1fr auto;
    min-block-size: 100dvh;
    background: var(--color-canvas, #f4f6f5);
    color: var(--color-ink, #14201c);
  }

  .head {
    padding: 14px 16px 8px;
    background: #0b3d2e;
    color: #f2efe6;
    position: sticky;
    top: 0;
    z-index: 3;
  }

  .head h1 {
    margin: 0;
    font-size: 1.05rem;
    letter-spacing: 0.02em;
  }

  .hijri {
    margin: 4px 0 0;
    font-size: 0.78rem;
    opacity: 0.85;
  }

  .body {
    padding: 12px 12px calc(12px + env(safe-area-inset-bottom));
    overflow: auto;
    min-width: 0;
  }

  .tabs {
    position: sticky;
    bottom: 0;
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: 1fr;
    gap: 2px;
    padding: 6px 4px calc(6px + env(safe-area-inset-bottom));
    background: #0b3d2e;
    overflow-x: auto;
    z-index: 3;
  }

  .tab {
    appearance: none;
    border: 0;
    background: transparent;
    color: #d9d2c0;
    font-size: 0.66rem;
    padding: 8px 2px;
    border-radius: 8px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .tab.active {
    background: #14563f;
    color: #ffffff;
  }
</style>
