<script lang="ts">
  import { onMount } from "svelte";
  import * as m from "$shared/i18n/messages";
  import Button from "$shared/ui/Button";
  import Chip from "$shared/ui/Chip";
  import Icon from "$shared/ui/Icon";
  import { BookOpenIcon, CheckIcon, TimeIcon } from "@hugeicons/core-free-icons";
  import { bundledRecitationFor, loadQuran, MUSHAF_PAGES } from "$shared/islamic";
  import type { QuranText } from "$shared/islamic";
  import {
    khatmahPlan,
    khatmahLog,
    setKhatmahPlan,
    recordKhatmahSession,
    remainingKhatmahToday,
    todayKey,
  } from "../../lib/islamic-state.svelte";
  import AyahRecitationButton from "./AyahRecitationButton.svelte";
  import RecitationBar from "./RecitationBar.svelte";

  /** The mushaf page the reader opens on, or null while the corpus loads. */
  let quran = $state<QuranText | null>(null);
  let failed = $state(false);
  let page = $state(1);
  let plan = $state(khatmahPlan());
  let remaining = $state(0);
  let sessionNote = $state("");
  let releaseWord = $state("");
  let releaseOpen = $state(false);

  const perPage = $derived.by(() => {
    if (!quran) return [];
    const rows: { surah: number; surahName: string; n: number; arabic: string; english: string }[] =
      [];
    for (const surah of quran.surahs) {
      for (const [n, arabic, english, ayahPage] of surah.ayahs) {
        if (ayahPage === page) {
          rows.push({ surah: surah.n, surahName: surah.name, n, arabic, english });
        }
      }
    }
    return rows;
  });

  /** The page's ayat the bundle carries a recording for, in reading order;
   *  only Surah al-Fatihah's are bundled for now. */
  const pageRecitation = $derived(
    perPage.map((row) => bundledRecitationFor(row.surah, row.n)).filter((track) => track !== null),
  );

  const plannedToday = $derived(
    (plan.morning ? plan.pagesPerSession : 0) + (plan.evening ? plan.pagesPerSession : 0),
  );

  onMount(async () => {
    try {
      quran = await loadQuran();
    } catch {
      failed = true;
    }
    refresh();
  });

  function refresh() {
    plan = khatmahPlan();
    remaining = remainingKhatmahToday(plan, khatmahLog(), new Date());
  }

  async function markSession(session: "morning" | "evening" | "newtab") {
    await recordKhatmahSession(session, plan.pagesPerSession, todayKey(new Date()));
    sessionNote =
      session === "morning"
        ? m.islamic_marked_morning()
        : session === "evening"
          ? m.islamic_marked_evening()
          : m.islamic_marked_newtab();
    refresh();
  }

  async function savePlan() {
    await setKhatmahPlan(plan);
    refresh();
  }

  async function releaseAzm() {
    if (releaseWord.trim().toLowerCase() !== "bismillah") return;
    plan = { ...plan, azm: false };
    releaseOpen = false;
    releaseWord = "";
    await savePlan();
  }
</script>

<div class="quran">
  {#if failed}
    <p class="empty">{m.islamic_corpus_unavailable()}</p>
  {:else if quran === null}
    <p class="empty">{m.islamic_loading()}</p>
  {:else}
    <header class="bar">
      <label class="page-jump">
        <span>{m.islamic_page({ page: page })}</span>
        <input
          type="number"
          min="1"
          max={MUSHAF_PAGES}
          value={page}
          oninput={(event) => {
            const next = Number(event.currentTarget.value);
            if (Number.isFinite(next) && next >= 1 && next <= MUSHAF_PAGES) page = Math.round(next);
          }}
          aria-label={m.islamic_page_aria()}
        />
      </label>
      <div class="page-nav">
        <Button
          variant="ghost"
          size="compact"
          onclick={() => (page = Math.max(1, page - 1))}
          aria-label={m.islamic_previous_page()}
        >
          <Icon icon={BookOpenIcon} />
          {m.islamic_previous_page()}
        </Button>
        <Button
          variant="ghost"
          size="compact"
          onclick={() => (page = Math.min(MUSHAF_PAGES, page + 1))}
          aria-label={m.islamic_next_page()}
        >
          {m.islamic_next_page()}
          <Icon icon={BookOpenIcon} />
        </Button>
      </div>
      <Chip label={m.islamic_khatmah()} />
    </header>

    {#if pageRecitation.length > 0}
      <RecitationBar tracks={pageRecitation} />
    {/if}

    <article class="mushaf" dir="rtl" lang="ar">
      {#each perPage as row (`${row.surah}:${row.n}`)}
        {@const track = bundledRecitationFor(row.surah, row.n)}
        {#if row.n === 1 && row.surah !== 1 && row.surah !== 9}
          <p class="surah-name">{row.surahName}</p>
        {/if}
        <div class="ayah-line">
          <p class="ayah" lang="ar">
            {row.arabic}
            <span class="mark" dir="ltr">﴿{row.n}﴾</span>
          </p>
          {#if track !== null}
            <AyahRecitationButton {track} />
          {/if}
        </div>
      {/each}
    </article>

    <section class="khatmah">
      <h3>{m.islamic_khatmah()}</h3>
      <p class="remaining">
        {m.islamic_pages_due({ pages: plannedToday })} — {m.islamic_remaining({ remaining })}
      </p>
      <div class="sessions">
        {#if plan.morning}
          <Button size="compact" onclick={() => void markSession("morning")}>
            <Icon icon={CheckIcon} />
            {m.islamic_mark_morning({ pages: plan.pagesPerSession })}
          </Button>
        {/if}
        {#if plan.evening}
          <Button size="compact" onclick={() => void markSession("evening")}>
            <Icon icon={CheckIcon} />
            {m.islamic_mark_evening({ pages: plan.pagesPerSession })}
          </Button>
        {/if}
        {#if plan.newtab}
          <Button size="compact" onclick={() => void markSession("newtab")}>
            <Icon icon={CheckIcon} />
            {m.islamic_mark_newtab({ pages: plan.pagesPerSession })}
          </Button>
        {/if}
        <span class="note">{sessionNote}</span>
      </div>
      <div class="plan-row">
        <label>
          {m.islamic_pages_per_session()}
          <input
            type="number"
            min="1"
            max="20"
            value={plan.pagesPerSession}
            oninput={(event) => {
              const next = Number(event.currentTarget.value);
              if (Number.isFinite(next) && next >= 1 && next <= 20) {
                plan = { ...plan, pagesPerSession: Math.round(next) };
              }
            }}
          />
        </label>
        <label class="switch-line">
          <input
            type="checkbox"
            checked={plan.morning}
            onchange={(event) => (plan = { ...plan, morning: event.currentTarget.checked })}
          />
          {m.islamic_session_morning()}
        </label>
        <label class="switch-line">
          <input
            type="checkbox"
            checked={plan.evening}
            onchange={(event) => (plan = { ...plan, evening: event.currentTarget.checked })}
          />
          {m.islamic_session_evening()}
        </label>
        <label class="switch-line">
          <input
            type="checkbox"
            checked={plan.newtab}
            onchange={(event) => (plan = { ...plan, newtab: event.currentTarget.checked })}
          />
          {m.islamic_session_newtab()}
        </label>
        <Button size="compact" onclick={() => void savePlan()}>{m.islamic_save()}</Button>
      </div>
      <div class="azm">
        <label class="switch-line">
          <input
            type="checkbox"
            checked={plan.azm}
            onchange={(event) => {
              if (event.currentTarget.checked) {
                plan = { ...plan, azm: true };
                void savePlan();
              } else {
                releaseOpen = true;
              }
            }}
          />
          <Icon icon={TimeIcon} />
          {m.islamic_azm_on()}
        </label>
        {#if releaseOpen}
          <div class="release">
            <p>{m.islamic_azm_release_note()}</p>
            <input
              type="text"
              bind:value={releaseWord}
              placeholder={m.islamic_azm_release_placeholder()}
              aria-label={m.islamic_azm_release_placeholder()}
            />
            <Button size="compact" variant="danger" onclick={() => void releaseAzm()}>
              {m.islamic_azm_release_confirm()}
            </Button>
            <Button size="compact" variant="ghost" onclick={() => (releaseOpen = false)}>
              {m.islamic_cancel()}
            </Button>
          </div>
        {/if}
      </div>
    </section>
  {/if}
</div>

<style>
  .quran {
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

  .page-jump {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: var(--font-size-body);
    color: var(--color-ink-subtle);
  }

  .page-jump input {
    inline-size: 5.5em;
    box-sizing: border-box;
  }

  .page-nav {
    display: inline-flex;
    gap: 6px;
  }

  .mushaf {
    display: grid;
    gap: 10px;
    padding: 16px;
    border-radius: var(--radius-card);
    background: var(--color-card);
    box-shadow: 0 0 0 1px var(--color-border);
    font-size: clamp(1.05rem, 0.9rem + 0.8vw, 1.5rem);
    line-height: 2.1;
    max-block-size: 46vh;
    overflow: auto;
  }

  .surah-name {
    font-weight: 600;
    color: var(--color-ink-subtle);
    border-block-end: 1px solid var(--color-border);
    padding-block-end: 8px;
  }

  .ayah-line {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .ayah-line .ayah {
    flex: 1 1 auto;
    min-width: 0;
  }

  .ayah .mark {
    font-size: 0.72em;
    color: var(--color-ink-subtle);
  }

  .khatmah {
    display: grid;
    gap: 10px;
    font-size: var(--font-size-body);
  }

  .khatmah h3 {
    margin: 0;
    font-size: var(--font-size-body);
    color: var(--color-ink-subtle);
  }

  .sessions,
  .plan-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
  }

  .plan-row label,
  .switch-line {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .plan-row input,
  .release input {
    box-sizing: border-box;
  }

  .release {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    padding: 10px;
    border-radius: var(--radius-card);
    background: var(--color-raised);
    box-shadow: 0 0 0 1px var(--color-border);
  }

  .release p {
    margin: 0;
    inline-size: 100%;
    color: var(--color-ink-subtle);
  }

  .note,
  .remaining,
  .empty {
    color: var(--color-ink-subtle);
  }

  .empty {
    padding: 20px;
    text-align: center;
  }
</style>
