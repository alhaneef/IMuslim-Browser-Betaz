<script lang="ts">
  import { onMount } from "svelte";
  import * as m from "$shared/i18n/messages";
  import Button from "$shared/ui/Button";
  import Icon from "$shared/ui/Icon";
  import { BookOpenIcon, Clock01Icon, Moon02Icon, SparklesIcon } from "@hugeicons/core-free-icons";
  import {
    bundledRecitationFor,
    formatHijriFirst,
    loadAdhkar,
    loadHadith,
    loadQuran,
    type AdhkarText,
    type HadithText,
    type QuranText,
  } from "$shared/islamic";
  import {
    companionsOf,
    khatmahLog,
    khatmahPlan,
    nextSolah,
    remainingKhatmahToday,
    solahConfig,
    todayTimes,
    type NextSolah,
  } from "../../lib/islamic-state.svelte";
  import AyahRecitationButton from "./AyahRecitationButton.svelte";
  import ZoneGlance from "./ZoneGlance.svelte";
  import { announcedSolah, clearAnnouncedSolah } from "../../lib/solah-reminders.svelte";
  import type { IslamicKind } from "../../lib/islamic-apps";

  let {
    onopen,
    ontasks,
    onnotes,
  }: {
    onopen: (kind: IslamicKind) => void;
    /** Opens Tasks, where the host can open it. */
    ontasks?: () => void;
    /** Opens Notes, where the host can open it. */
    onnotes?: () => void;
  } = $props();

  let quran = $state<QuranText | null>(null);
  let hadith = $state<HadithText | null>(null);
  let adhkar = $state<AdhkarText | null>(null);
  let now = $state(new Date());
  let hijriLine = $state("");
  let ayah = $state<ReturnType<typeof companionsOf>["ayah"] | null>(null);
  let dailyHadith = $state<ReturnType<typeof companionsOf>["hadith"] | null>(null);
  let dhikr = $state<ReturnType<typeof companionsOf>["adhkar"] | null>(null);
  let times = $state<ReturnType<typeof todayTimes>>(null);
  let coming = $state<NextSolah | null>(null);
  let khatmahRemaining = $state(0);
  let khatmahPlanned = $state(0);

  const ready = $derived(quran !== null && hadith !== null && adhkar !== null);
  /** The day's ayah's bundled recording, when the bundle carries it. */
  let ayahRecitation = $derived(
    ayah === null ? null : bundledRecitationFor(ayah.surah, ayah.numberInSurah),
  );
  let notice = $derived(announcedSolah());

  // A solah notice stands for a few minutes, then puts itself away.
  $effect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => clearAnnouncedSolah(), 8 * 60 * 1000);
    return () => window.clearTimeout(timer);
  });

  function clock(minutes: number): string {
    const h = Math.floor(minutes / 60);
    const mm = Math.round(minutes % 60);
    return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
  }

  function refresh() {
    hijriLine = formatHijriFirst(now);
    if (quran && hadith && adhkar) {
      const made = companionsOf(now, { quran, hadith, adhkar });
      ayah = made.ayah;
      dailyHadith = made.hadith;
      dhikr = made.adhkar;
    }
    const config = solahConfig();
    times = todayTimes(now, config);
    coming =
      times === null ? null : nextSolah(times, now.getHours() * 60 + now.getMinutes(), config);
    const plan = khatmahPlan();
    khatmahRemaining = remainingKhatmahToday(plan, khatmahLog(), now);
    khatmahPlanned =
      (plan.morning ? plan.pagesPerSession : 0) + (plan.evening ? plan.pagesPerSession : 0);
  }

  $effect(() => {
    const timer = window.setInterval(() => {
      now = new Date();
      refresh();
    }, 30000);
    return () => window.clearInterval(timer);
  });

  onMount(async () => {
    try {
      [quran, hadith, adhkar] = await Promise.all([
        loadQuran(),
        loadHadith("bukhari"),
        loadAdhkar(),
      ]);
    } catch {
      // The cards stay out of the way when a corpus will not verify; the
      // dashboard never shows unverified sacred text.
    }
    refresh();
  });
</script>

<section class="day" aria-label={m.islamic_dashboard()}>
  <p class="hijri" aria-label={m.islamic_hijri_date()}>{hijriLine}</p>
  {#if notice}
    <div class="notice" role="status">
      <Icon icon={Clock01Icon} />
      <span>{m.islamic_solah_announced({ name: notice.name })}</span>
      <button
        type="button"
        class="dismiss"
        onclick={() => clearAnnouncedSolah()}
        aria-label={m.islamic_notice_dismiss()}
      >
        ×
      </button>
    </div>
  {/if}
  {#if ready}
    <div class="cards">
      {#if ayah}
        <article class="card">
          <header class="ayah-head">
            <span class="ref">{m.islamic_ayah_of_day()}</span>
            {#if ayahRecitation}
              <AyahRecitationButton track={ayahRecitation} />
            {/if}
          </header>
          <p dir="rtl" lang="ar" class="ar">{ayah.arabic}</p>
          <p class="sub">{ayah.english}</p>
          <footer>
            {ayah.surahNameEn}
            {ayah.surah}:{ayah.numberInSurah}
          </footer>
        </article>
      {/if}
      {#if dailyHadith}
        <article class="card">
          <p class="sub clamp">{dailyHadith.english}</p>
          <footer>
            {m.islamic_hadith_of_day()} — {dailyHadith.collectionEn}
            {dailyHadith.number}
          </footer>
        </article>
      {/if}
      {#if dhikr}
        <article class="card">
          <p dir="rtl" lang="ar" class="ar small">{dhikr.text}</p>
          <footer>{m.islamic_adhkar()} — {dhikr.category}</footer>
        </article>
      {/if}
    </div>
  {/if}
  <ZoneGlance {ontasks} {onnotes} />
  <div class="row">
    {#if coming}
      <Button size="compact" onclick={() => onopen("solah")}>
        <Icon icon={Clock01Icon} />
        {m.islamic_next_solah()}
        {m.islamic_prayer_name({ name: coming.name })}
        {clock(coming.adhan)}
        {#if coming.iqomah !== null}
          · Iqomah {clock(coming.iqomah)}
        {/if}
      </Button>
    {:else}
      <Button size="compact" onclick={() => onopen("solah")}>
        <Icon icon={Clock01Icon} />
        {m.islamic_solah_times()}
      </Button>
    {/if}
    {#if khatmahPlanned > 0}
      <Button size="compact" onclick={() => onopen("quran")}>
        <Icon icon={BookOpenIcon} />
        {m.islamic_khatmah()} — {m.islamic_remaining({ remaining: khatmahRemaining })}
      </Button>
    {:else}
      <Button size="compact" onclick={() => onopen("quran")}>
        <Icon icon={BookOpenIcon} />
        {m.islamic_khatmah()}
      </Button>
    {/if}
    <Button size="compact" onclick={() => onopen("hadith")}>
      <Icon icon={Moon02Icon} />
      {m.islamic_hadith()}
    </Button>
    <Button size="compact" onclick={() => onopen("adhkar")}>
      <Icon icon={SparklesIcon} />
      {m.islamic_adhkar()}
    </Button>
    <Button size="compact" onclick={() => onopen("calendar")}>
      {m.islamic_calendar()}
    </Button>
  </div>
</section>

<style>
  .day {
    display: grid;
    gap: 10px;
    min-width: 0;
  }

  .hijri {
    margin: 0;
    font-size: var(--font-size-body);
    color: var(--color-ink-subtle);
  }

  .notice {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    border-radius: var(--radius-card);
    background: var(--sky-card, var(--color-card));
    box-shadow: 0 0 0 1px var(--sky-card-rim, var(--color-border));
    font-size: var(--font-size-body);
    min-width: 0;
  }

  .notice span {
    flex: 1 1 auto;
    min-width: 0;
  }

  .notice .dismiss {
    appearance: none;
    border: 0;
    background: transparent;
    color: var(--color-ink-subtle);
    font-size: 1rem;
    line-height: 1;
    padding: 2px 6px;
    border-radius: 999px;
    cursor: pointer;
    flex: none;
  }

  .notice .dismiss:hover {
    background: var(--color-raised);
    color: var(--color-ink);
  }

  .cards {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
    gap: 10px;
  }

  .card {
    display: grid;
    gap: 6px;
    align-content: start;
    padding: 12px;
    border-radius: var(--radius-card);
    background: var(--sky-card, var(--color-card));
    box-shadow: 0 0 0 1px var(--sky-card-rim, var(--color-border));
    min-width: 0;
    max-block-size: 26vh;
    overflow: auto;
  }

  .ar {
    margin: 0;
    font-size: clamp(0.95rem, 0.85rem + 0.4vw, 1.2rem);
    line-height: 1.9;
  }

  .ar.small {
    font-size: clamp(0.9rem, 0.82rem + 0.3vw, 1.1rem);
  }

  .ayah-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    min-height: 26px;
  }

  .ayah-head .ref {
    color: var(--color-ink-subtle);
    font-size: var(--font-size-caption);
  }

  .sub {
    margin: 0;
    color: var(--color-ink-subtle);
    line-height: 1.5;
    font-size: var(--font-size-body);
  }

  .clamp {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 4;
    line-clamp: 4;
    overflow: hidden;
  }

  footer {
    color: var(--color-ink-subtle);
    font-size: var(--font-size-caption);
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
</style>
