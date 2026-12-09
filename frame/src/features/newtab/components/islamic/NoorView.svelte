<script lang="ts">
  import { onMount } from "svelte";
  import * as m from "$shared/i18n/messages";
  import Chip from "$shared/ui/Chip";
  import SearchField from "$shared/ui/SearchField";
  import {
    loadAdhkar,
    loadHadith,
    loadQuran,
    type AdhkarText,
    type HadithText,
  } from "$shared/islamic";
  import { Noor, type NoorHit } from "../../lib/noor";

  let query = $state("");
  let engine = $state<Noor | null>(null);
  let failed = $state(false);
  let results = $state<NoorHit[]>([]);
  let searched = $state(false);

  const quranOnly = $derived(results.filter((hit) => hit.corpus === "quran"));
  const hadithOnly = $derived(results.filter((hit) => hit.corpus === "hadith"));
  const adhkarOnly = $derived(results.filter((hit) => hit.corpus === "adhkar"));

  $effect(() => {
    const terms = query.trim();
    if (engine === null || terms === "") {
      results = [];
      searched = terms !== "";
      return;
    }
    results = engine.search(terms);
    searched = true;
  });

  onMount(async () => {
    try {
      const [quran, bukhari, muslim, adhkar] = await Promise.all([
        loadQuran(),
        loadHadith("bukhari"),
        loadHadith("muslim"),
        loadAdhkar(),
      ]);
      engine = new Noor(quran, [bukhari, muslim] as HadithText[], adhkar as AdhkarText);
    } catch {
      failed = true;
    }
  });
</script>

<div class="noor">
  <header class="bar">
    <SearchField
      bind:value={query}
      label={m.islamic_noor_search()}
      placeholder={m.islamic_noor_placeholder()}
      size="page"
    />
    <Chip label={m.islamic_noor_offline()} />
  </header>

  {#if failed}
    <p class="empty">{m.islamic_corpus_unavailable()}</p>
  {:else if engine === null}
    <p class="empty">{m.islamic_noor_building()}</p>
  {:else if searched && results.length === 0}
    <p class="empty">{m.islamic_noor_nothing()}</p>
  {:else if results.length > 0}
    {#if quranOnly.length}
      <h3>{m.islamic_quran()}</h3>
      {#each quranOnly as hit (hit.id)}
        <article class="hit">
          <p dir="rtl" lang="ar" class="ar">{hit.arabic}</p>
          <p class="sub">{hit.english}</p>
          <footer>{hit.citation}</footer>
        </article>
      {/each}
    {/if}
    {#if hadithOnly.length}
      <h3>{m.islamic_hadith()}</h3>
      {#each hadithOnly as hit (hit.id)}
        <article class="hit">
          <p dir="rtl" lang="ar" class="ar">{hit.arabic}</p>
          <p class="sub">{hit.english}</p>
          <footer>{hit.citation}</footer>
        </article>
      {/each}
    {/if}
    {#if adhkarOnly.length}
      <h3>{m.islamic_adhkar()}</h3>
      {#each adhkarOnly as hit (hit.id)}
        <article class="hit">
          <p dir="rtl" lang="ar" class="ar">{hit.arabic}</p>
          <footer>{hit.citation}</footer>
        </article>
      {/each}
    {/if}
  {:else}
    <p class="empty">{m.islamic_noor_hint()}</p>
  {/if}
</div>

<style>
  .noor {
    display: grid;
    gap: 12px;
    min-width: 0;
  }

  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
  }

  .bar :global(.ui-search) {
    flex: 1 1 260px;
    max-inline-size: 460px;
  }

  h3 {
    margin: 4px 0 0;
    font-size: var(--font-size-body);
    color: var(--color-ink-subtle);
  }

  .hit {
    display: grid;
    gap: 6px;
    padding: 12px;
    border-radius: var(--radius-card);
    background: var(--color-card);
    box-shadow: 0 0 0 1px var(--color-border);
  }

  .ar {
    margin: 0;
    font-size: clamp(1rem, 0.9rem + 0.4vw, 1.25rem);
    line-height: 1.9;
  }

  .sub,
  footer {
    margin: 0;
    color: var(--color-ink-subtle);
    font-size: var(--font-size-body);
    line-height: 1.5;
  }

  .empty {
    padding: 20px;
    text-align: center;
    color: var(--color-ink-subtle);
  }
</style>
