<script lang="ts">
  import { onMount } from "svelte";
  import * as m from "$shared/i18n/messages";
  import Button from "$shared/ui/Button";
  import { loadHadith, type HadithText } from "$shared/islamic";
  import { solahLock } from "$domain/solah-lock";

  /** The lock standing now, or nothing. The browser draws this surface in
   *  only while a lock stands, so the modal itself needs no arrival state. */
  const standing = $derived(solahLock.state());
  const held = $derived(solahLock.held());

  let nowMinute = $state(new Date().getHours() * 60 + new Date().getMinutes());
  // The countdown is minutes, so a slow tick is early, never late.
  $effect(() => {
    const timer = window.setInterval(() => {
      const now = new Date();
      nowMinute = now.getHours() * 60 + now.getMinutes();
    }, 15_000);
    return () => window.clearInterval(timer);
  });

  /** Minutes until the window lifts, counted across midnight when a late
   *  Iqomah's window runs past it. */
  const remaining = $derived.by(() => {
    if (!standing) return 0;
    return (((standing.lifts - nowMinute) % 1440) + 1440) % 1440;
  });

  /** The entering adhkar, quoted from the bundled corpora by the reference
   *  the product records for it; when a corpus will not verify, the
   *  reference line still stands and nothing is invented. */
  let adhkar = $state<{ arabic: string; english: string } | null>(null);
  onMount(async () => {
    try {
      const [bukhari, muslim] = await Promise.all([loadHadith("bukhari"), loadHadith("muslim")]);
      adhkar = enteringAdhkar(bukhari, 6317) ?? enteringAdhkar(muslim, 597);
    } catch {
      // The reference line carries the citation on its own.
    }
  });

  function enteringAdhkar(text: HadithText, number: number) {
    const row = text.hadiths.find((entry) => entry[1] === number);
    if (!row) return null;
    return { arabic: row[3], english: row[4] };
  }

  const SNOOZES = [2, 5, 10] as const;
</script>

{#if standing}
  <div class="veil">
    <div
      class="lock"
      role="dialog"
      aria-modal="true"
      aria-label={m.islamic_lock_title({ name: m.islamic_prayer_name({ name: standing.prayer }) })}
    >
      <p class="title">
        {m.islamic_lock_title({ name: m.islamic_prayer_name({ name: standing.prayer }) })}
      </p>
      {#if adhkar}
        <p dir="rtl" lang="ar" class="ar">{adhkar.arabic}</p>
        <p class="en">{adhkar.english}</p>
      {/if}
      <p class="ref">{m.islamic_lock_adhkar_ref()}</p>
      {#if held !== null}
        <p class="note" role="status">{m.islamic_lock_held()}</p>
      {/if}
      {#if standing.strict}
        <p class="note">{m.islamic_lock_strict_note()}</p>
      {:else if remaining > 0}
        <p class="window">{m.islamic_lock_window({ minutes: remaining })}</p>
        <div class="snooze">
          {#each SNOOZES as minutes (minutes)}
            <Button size="compact" onclick={() => void solahLock.snooze(minutes)}>
              {m.islamic_lock_snooze({ minutes })}
            </Button>
          {/each}
        </div>
      {/if}
      <Button variant="primary" onclick={() => void solahLock.confirm()}>
        {m.islamic_lock_confirm()}
      </Button>
    </div>
  </div>
{/if}

<style>
  .veil {
    position: fixed;
    inset: 0;
    z-index: 60;
    display: grid;
    place-items: center;
    padding: clamp(12px, 4vw, 40px);
    background: var(--color-chrome);
    color: var(--color-ink);
    overflow: auto;
  }

  .lock {
    display: grid;
    justify-items: center;
    gap: 10px;
    max-inline-size: 34rem;
    inline-size: 100%;
    padding: clamp(16px, 4vw, 32px);
    border-radius: var(--radius-card);
    background: var(--color-card);
    box-shadow: 0 0 0 1px var(--color-border);
    text-align: center;
    min-width: 0;
  }

  .title {
    margin: 0;
    font-size: var(--font-size-body);
    color: var(--color-ink);
  }

  .ar {
    margin: 0;
    font-size: clamp(1rem, 0.92rem + 0.4vw, 1.25rem);
    line-height: 1.9;
  }

  .en {
    margin: 0;
    color: var(--color-ink-subtle);
    line-height: 1.5;
    font-size: var(--font-size-body);
  }

  .ref {
    margin: 0;
    color: var(--color-ink-subtle);
    font-size: var(--font-size-caption);
  }

  .window {
    margin: 0;
    color: var(--color-ink-subtle);
    font-size: var(--font-size-body);
  }

  .note {
    margin: 0;
    color: var(--color-ink-subtle);
    font-size: var(--font-size-caption);
  }

  .snooze {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 6px;
  }
</style>
