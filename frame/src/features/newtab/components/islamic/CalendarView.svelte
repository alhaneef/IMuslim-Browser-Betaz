<script lang="ts">
  import { onMount } from "svelte";
  import * as m from "$shared/i18n/messages";
  import Button from "$shared/ui/Button";
  import { HIJRI_MONTHS, hijriOf } from "$shared/islamic";
  import { hijriMonthGrid } from "../../lib/islamic-calendar";

  /** The month the grid shows, Hijri year and month, 1..12. */
  let year = $state(0);
  let month = $state(0);
  let today = $state<Date | null>(null);

  const grid = $derived(year > 0 && month > 0 ? hijriMonthGrid(year, month, today) : null);
  const monthName = $derived(HIJRI_MONTHS[month - 1] ?? { en: "", ar: "" });

  onMount(() => {
    const now = new Date();
    today = now;
    const h = hijriOf(now);
    year = h.year;
    month = h.month;
  });

  function step(by: number) {
    let nextMonth = month + by;
    let nextYear = year;
    if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    if (nextMonth < 1) {
      nextMonth = 12;
      nextYear -= 1;
    }
    year = nextYear;
    month = nextMonth;
  }
</script>

<div class="calendar">
  <header class="bar">
    <Button
      size="compact"
      variant="ghost"
      onclick={() => step(-1)}
      aria-label={m.islamic_previous_month()}
    >
      {m.islamic_previous_month()}
    </Button>
    <h3 lang="ar" dir="rtl">{monthName.ar} {year}</h3>
    <span class="latin">{monthName.en} {year} AH</span>
    <Button
      size="compact"
      variant="ghost"
      onclick={() => step(1)}
      aria-label={m.islamic_next_month()}
    >
      {m.islamic_next_month()}
    </Button>
    <Button
      size="compact"
      variant="ghost"
      onclick={() => {
        const now = new Date();
        const h = hijriOf(now);
        year = h.year;
        month = h.month;
      }}
    >
      {m.islamic_today()}
    </Button>
  </header>

  {#if grid}
    <div class="days" role="grid" aria-label={`${monthName.en} ${year}`}>
      {#each grid as cell (cell.key)}
        <div
          class="day"
          class:today={cell.isToday}
          class:white={cell.whiteDay}
          role="gridcell"
          aria-label={`${cell.hijriDay} ${monthName.en} — ${cell.gregorianLabel}`}
        >
          <span class="hijri">{cell.hijriDay}</span>
          <span class="greg">{cell.gregorianLabel}</span>
        </div>
      {/each}
    </div>
    <p class="note">{m.islamic_white_days_note()}</p>
  {:else}
    <p class="note">{m.islamic_loading()}</p>
  {/if}
</div>

<style>
  .calendar {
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

  .bar h3 {
    margin: 0;
    font-size: var(--font-size-body);
  }

  .latin {
    color: var(--color-ink-subtle);
    font-size: var(--font-size-body);
  }

  .days {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 4px;
  }

  .day {
    display: grid;
    gap: 2px;
    justify-items: center;
    padding: 8px 2px;
    border-radius: var(--radius-card);
    background: var(--color-card);
    box-shadow: 0 0 0 1px var(--color-border);
    min-width: 0;
  }

  .day.white {
    box-shadow: 0 0 0 1px var(--color-accent);
  }

  .day.today {
    background: var(--color-raised);
    box-shadow: 0 0 0 2px var(--color-accent);
  }

  .hijri {
    font-size: var(--font-size-body);
  }

  .greg {
    color: var(--color-ink-subtle);
    font-size: var(--font-size-caption);
  }

  .note {
    margin: 0;
    color: var(--color-ink-subtle);
    font-size: var(--font-size-body);
  }
</style>
