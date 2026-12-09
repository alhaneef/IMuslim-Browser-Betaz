<script lang="ts">
  import { onMount } from "svelte";
  import * as m from "$shared/i18n/messages";
  import Button from "$shared/ui/Button";
  import Badge from "$shared/ui/Badge";
  import Chip from "$shared/ui/Chip";
  import { loadAdhkar } from "$shared/islamic";
  import type { AdhkarText } from "$shared/islamic";
  import { adhkarOfMoment } from "$shared/islamic";
  import {
    reminderConfig,
    setReminderConfig,
    type ReminderConfig,
  } from "../../lib/islamic-state.svelte";

  let adhkar = $state<AdhkarText | null>(null);
  let failed = $state(false);
  let openCategory = $state<number | null>(null);
  /** The counted session: how many times each dhikr has been said now. */
  let counted = $state<Record<number, number>>({});
  let config = $state(reminderConfig());
  let savedNote = $state("");
  let moment = $state<ReturnType<typeof adhkarOfMoment> | null>(null);

  onMount(async () => {
    try {
      adhkar = await loadAdhkar();
      moment = adhkarOfMoment(adhkar);
    } catch {
      failed = true;
    }
  });

  function bump(entryId: number, target: number) {
    const at = counted[entryId] ?? 0;
    counted = { ...counted, [entryId]: at >= target ? 0 : at + 1 };
  }

  async function save() {
    const bounded: ReminderConfig = {
      ...config,
      minutes: Math.min(240, Math.max(5, Math.round(config.minutes))),
    };
    await setReminderConfig(bounded);
    config = bounded;
    savedNote = m.islamic_saved();
  }
</script>

<div class="adhkar">
  {#if failed || adhkar === null}
    <p class="empty">{failed ? m.islamic_corpus_unavailable() : m.islamic_loading()}</p>
  {:else}
    {#if moment}
      <article class="moment">
        <Chip label={m.islamic_adhkar_of_moment()} />
        <p dir="rtl" lang="ar" class="ar">{moment.text}</p>
        <footer>{moment.category}</footer>
      </article>
    {/if}

    <section class="reminders">
      <h3>{m.islamic_reminders()}</h3>
      <div class="row">
        <label>
          {m.islamic_reminder_minutes()}
          <input
            type="number"
            min="5"
            max="240"
            value={config.minutes}
            oninput={(event) => {
              const next = Number(event.currentTarget.value);
              if (Number.isFinite(next)) config = { ...config, minutes: next };
            }}
          />
        </label>
        <label>
          {m.islamic_quiet_from()}
          <input
            type="number"
            min="0"
            max="1439"
            value={config.quietFrom ?? ""}
            oninput={(event) => {
              const raw = event.currentTarget.value;
              config = { ...config, quietFrom: raw === "" ? null : Number(raw) };
            }}
          />
        </label>
        <label>
          {m.islamic_quiet_to()}
          <input
            type="number"
            min="0"
            max="1439"
            value={config.quietTo ?? ""}
            oninput={(event) => {
              const raw = event.currentTarget.value;
              config = { ...config, quietTo: raw === "" ? null : Number(raw) };
            }}
          />
        </label>
        <label>
          {m.islamic_presentation()}
          <select
            value={config.presentation}
            onchange={(event) =>
              (config = {
                ...config,
                presentation: event.currentTarget.value as ReminderConfig["presentation"],
              })}
          >
            <option value="toast">{m.islamic_toast()}</option>
            <option value="modal">{m.islamic_modal()}</option>
            <option value="both">{m.islamic_both()}</option>
          </select>
        </label>
        <Button size="compact" onclick={() => void save()}>{m.islamic_save()}</Button>
        <span class="note">{savedNote}</span>
      </div>
    </section>

    <nav class="categories" aria-label={m.islamic_adhkar()}>
      {#each adhkar.categories as category (category.id)}
        {#if openCategory === null || openCategory === category.id}
          <Button
            size="compact"
            variant="ghost"
            onclick={() => (openCategory = openCategory === category.id ? null : category.id)}
          >
            {category.name}
            <Badge>{category.entries.length}</Badge>
          </Button>
        {/if}
      {/each}
      {#if openCategory !== null}
        <Button size="compact" variant="ghost" onclick={() => (openCategory = null)}>
          {m.islamic_all_categories()}
        </Button>
      {/if}
    </nav>

    {#if openCategory !== null}
      {@const category = adhkar.categories.find((c) => c.id === openCategory)}
      {#if category}
        <div class="entries">
          {#each category.entries as [id, textAr, count] (id)}
            <article class="entry">
              <p dir="rtl" lang="ar" class="ar">{textAr}</p>
              <div class="count-row">
                <Button size="compact" onclick={() => bump(id, count)}>
                  {m.islamic_count({ at: counted[id] ?? 0, of: count })}
                </Button>
              </div>
            </article>
          {/each}
        </div>
      {/if}
    {/if}
  {/if}
</div>

<style>
  .adhkar {
    display: grid;
    gap: 12px;
    min-width: 0;
  }

  .moment {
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

  footer {
    color: var(--color-ink-subtle);
    font-size: var(--font-size-body);
  }

  .reminders h3 {
    margin: 0;
    font-size: var(--font-size-body);
    color: var(--color-ink-subtle);
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
  }

  .row label {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--color-ink-subtle);
  }

  .row input,
  .row select {
    box-sizing: border-box;
  }

  .note {
    color: var(--color-ink-subtle);
  }

  .categories {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    max-block-size: 20vh;
    overflow: auto;
  }

  .entries {
    display: grid;
    gap: 10px;
    max-block-size: 46vh;
    overflow: auto;
  }

  .entry {
    display: grid;
    gap: 8px;
    padding: 12px;
    border-radius: var(--radius-card);
    background: var(--color-card);
    box-shadow: 0 0 0 1px var(--color-border);
  }

  .empty {
    padding: 20px;
    text-align: center;
    color: var(--color-ink-subtle);
  }
</style>
