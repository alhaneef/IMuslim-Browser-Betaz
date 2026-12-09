<script lang="ts">
  import { onMount } from "svelte";
  import * as m from "$shared/i18n/messages";
  import Button from "$shared/ui/Button";
  import Chip from "$shared/ui/Chip";
  import SearchField from "$shared/ui/SearchField";
  import SegmentedControl from "$shared/ui/SegmentedControl";
  import { loadHadith } from "$shared/islamic";
  import type { HadithText } from "$shared/islamic";
  import { hadithOfDay } from "$shared/islamic";
  import { hijriOf } from "$shared/islamic";

  let bukhari = $state<HadithText | null>(null);
  let muslim = $state<HadithText | null>(null);
  let failed = $state(false);
  let collection = $state<"bukhari" | "muslim">("bukhari");
  let query = $state("");
  let chapter = $state<number | null>(null);

  const text = $derived(collection === "bukhari" ? bukhari : muslim);
  const daily = $derived.by(() => {
    if (!bukhari || !muslim) return null;
    const source = collection === "bukhari" ? bukhari : muslim;
    return hadithOfDay(source, hijriOf(new Date()));
  });
  const chapterName = $derived.by(() => {
    if (!text || chapter === null) return "";
    const found = text.chapters.find(([id]) => id === chapter);
    return found ? found[2] : "";
  });

  /** The matches for the current query or chapter, Arabic and English both
   *  searched, bounded so a broad query stays quick. */
  const matches = $derived.by(() => {
    if (!text) return [];
    const rows = text.hadiths.filter(([, , chapterId, ar, en]) => {
      if (chapter !== null && chapterId !== chapter) return false;
      const needle = query.trim().toLowerCase();
      if (!needle) return true;
      return ar.includes(needle) || en.toLowerCase().includes(needle);
    });
    return rows.slice(0, 60);
  });

  onMount(async () => {
    try {
      [bukhari, muslim] = await Promise.all([loadHadith("bukhari"), loadHadith("muslim")]);
    } catch {
      failed = true;
    }
  });
</script>

<div class="hadith">
  {#if failed}
    <p class="empty">{m.islamic_corpus_unavailable()}</p>
  {:else if !text}
    <p class="empty">{m.islamic_loading()}</p>
  {:else}
    <header class="bar">
      <SegmentedControl
        bind:value={collection}
        label={m.islamic_collection()}
        options={[
          { value: "bukhari", label: m.islamic_bukhari() },
          { value: "muslim", label: m.islamic_muslim() },
        ]}
      />
      <SearchField
        bind:value={query}
        label={m.islamic_search_hadith()}
        placeholder={m.islamic_search_hadith()}
      />
    </header>

    {#if daily}
      <article class="daily">
        <Chip label={m.islamic_hadith_of_day()} />
        <p dir="rtl" lang="ar" class="ar">{daily.arabic}</p>
        <p class="en">{daily.english}</p>
        <footer>{daily.collectionEn} — {m.islamic_number({ number: daily.number })}</footer>
      </article>
    {/if}

    {#if chapter !== null}
      <div class="crumb">
        <Button size="compact" variant="ghost" onclick={() => (chapter = null)}>
          {m.islamic_all_chapters()}
        </Button>
        <span>{chapterName}</span>
      </div>
    {/if}

    {#if query.trim() === "" && chapter === null}
      <nav class="chapters" aria-label={m.islamic_chapters()}>
        {#each text.chapters as [id, , en] (id)}
          <Button size="compact" variant="ghost" onclick={() => (chapter = id)}>{en}</Button>
        {/each}
      </nav>
    {:else if matches.length === 0}
      <p class="empty">{m.islamic_no_results()}</p>
    {:else}
      <div class="list">
        {#each matches as [id, num, , ar, en] (id)}
          <article class="entry">
            <p dir="rtl" lang="ar" class="ar">{ar}</p>
            <p class="en">{en}</p>
            <footer>{text.title.en} — {m.islamic_number({ number: num })}</footer>
          </article>
        {/each}
      </div>
    {/if}
  {/if}
</div>

<style>
  .hadith {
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
    flex: 1 1 220px;
    max-inline-size: 380px;
  }

  .daily,
  .entry {
    display: grid;
    gap: 8px;
    padding: 14px;
    border-radius: var(--radius-card);
    background: var(--color-card);
    box-shadow: 0 0 0 1px var(--color-border);
  }

  .ar {
    margin: 0;
    font-size: clamp(1.02rem, 0.9rem + 0.5vw, 1.3rem);
    line-height: 1.9;
  }

  .en,
  footer {
    margin: 0;
    color: var(--color-ink-subtle);
    line-height: 1.6;
  }

  footer {
    font-size: var(--font-size-body);
  }

  .chapters {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    max-block-size: 22vh;
    overflow: auto;
  }

  .list {
    display: grid;
    gap: 10px;
    max-block-size: 52vh;
    overflow: auto;
    padding-inline-end: 4px;
  }

  .crumb {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--color-ink-subtle);
  }

  .empty {
    padding: 20px;
    text-align: center;
    color: var(--color-ink-subtle);
  }
</style>
