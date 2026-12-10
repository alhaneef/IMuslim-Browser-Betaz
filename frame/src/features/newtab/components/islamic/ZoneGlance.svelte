<script lang="ts">
  import { untrack } from "svelte";
  import * as m from "$shared/i18n/messages";
  import Icon from "$shared/ui/Icon";
  import Button from "$shared/ui/Button";
  import { CheckIcon, Note01Icon, PlusIcon } from "@hugeicons/core-free-icons";
  import { taskSession } from "$domain/resources";
  import { noteSession, type NoteSummary } from "$domain/notes";
  import { tabs } from "$domain/tabs";

  let {
    ontasks,
    onnotes,
  }: {
    /** Opens Tasks, where the host can open it. */
    ontasks?: () => void;
    /** Opens Notes, where the host can open it. */
    onnotes?: () => void;
  } = $props();

  const profile = $derived(tabs.profile()?.id ?? "");
  const tasks = $derived(profile === "" ? null : untrack(() => taskSession(profile, "dashboard")));
  const notes = $derived(profile === "" ? null : untrack(() => noteSession(profile, "dashboard")));

  // The glance follows its sessions while it shows: they start here and stop
  // when the dashboard goes away, and a profile change is a new glance.
  $effect(() => {
    const currentTasks = tasks;
    const currentNotes = notes;
    if (currentTasks === null && currentNotes === null) return;
    return untrack(() => {
      if (currentTasks) {
        currentTasks.setView("today", dayKey(new Date()));
        void currentTasks.start("");
      }
      if (currentNotes) void currentNotes.start();
      return () => {
        currentTasks?.stop();
        currentNotes?.stop();
      };
    });
  });

  /** The local calendar day, which is what a task's due date is written in. */
  function dayKey(at: Date): string {
    return `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, "0")}-${String(at.getDate()).padStart(2, "0")}`;
  }

  const due = $derived((tasks?.rows ?? []).filter((row) => row.status !== "done"));
  const dueCount = $derived((tasks?.counts.today ?? 0) + (tasks?.counts.overdue ?? 0));
  const pinned = $derived(
    (notes?.items ?? []).filter((item) => item.pinned && !item.trashed).slice(0, 5),
  );

  let draft = $state("");

  async function add(): Promise<void> {
    const session = tasks;
    const title = draft.trim();
    if (!session || title === "") return;
    draft = "";
    await session.create({
      title,
      dueDate: dayKey(new Date()),
      inbox: false,
      priority: "none",
    });
  }

  function noteTitle(note: NoteSummary): string {
    return note.title.trim() === "" ? m.islamic_zone_note_untitled() : note.title;
  }
</script>

<section class="zone" aria-label={m.islamic_zone_label()}>
  <div class="column">
    <header>
      <h3>{m.islamic_zone_tasks()}</h3>
      {#if dueCount > 0}
        <span class="count">{m.islamic_zone_due({ count: dueCount })}</span>
      {/if}
    </header>
    {#if due.length === 0}
      <p class="empty">{m.islamic_zone_tasks_empty()}</p>
    {:else}
      <ul class="tasks">
        {#each due.slice(0, 5) as row (row.id)}
          <li>
            <button
              type="button"
              class="done"
              onclick={() => void tasks?.setStatus(row.id, "done")}
              aria-label={m.islamic_zone_done({ title: row.title })}
            >
              <Icon icon={CheckIcon} size={13} />
            </button>
            <span class="title">{row.title}</span>
          </li>
        {/each}
      </ul>
    {/if}
    <form
      class="add"
      onsubmit={(event) => {
        event.preventDefault();
        void add();
      }}
    >
      <input
        type="text"
        bind:value={draft}
        placeholder={m.islamic_zone_add_placeholder()}
        aria-label={m.islamic_zone_add()}
        maxlength="200"
      />
      <Button size="compact" type="submit" disabled={draft.trim() === ""}>
        <Icon icon={PlusIcon} size={13} />
        {m.islamic_zone_add()}
      </Button>
    </form>
    {#if ontasks}
      <Button size="compact" onclick={ontasks}>{m.islamic_open_tasks()}</Button>
    {/if}
  </div>

  <div class="column">
    <header>
      <h3>{m.islamic_zone_notes()}</h3>
    </header>
    {#if pinned.length === 0}
      <p class="empty">{m.islamic_zone_notes_empty()}</p>
    {:else}
      <ul class="notes">
        {#each pinned as note (note.id)}
          <li>
            <button type="button" class="note" onclick={() => onnotes?.()} title={noteTitle(note)}>
              <Icon icon={Note01Icon} size={13} />
              <span class="title">{noteTitle(note)}</span>
            </button>
          </li>
        {/each}
      </ul>
    {/if}
    {#if onnotes}
      <Button size="compact" onclick={onnotes}>{m.islamic_open_notes()}</Button>
    {/if}
  </div>
</section>

<style>
  .zone {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
    gap: 10px;
    min-width: 0;
  }

  .column {
    display: grid;
    align-content: start;
    gap: 8px;
    padding: 12px;
    border-radius: var(--radius-card);
    background: var(--sky-card, var(--color-card));
    box-shadow: 0 0 0 1px var(--sky-card-rim, var(--color-border));
    min-width: 0;
  }

  header {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 6px;
    min-width: 0;
  }

  header h3 {
    margin: 0;
    font-size: var(--font-size-body);
    color: var(--color-ink-subtle);
  }

  .count {
    color: var(--color-ink-subtle);
    font-size: var(--font-size-caption);
    white-space: nowrap;
  }

  .empty {
    margin: 0;
    color: var(--color-ink-subtle);
    font-size: var(--font-size-body);
  }

  .tasks,
  .notes {
    display: grid;
    gap: 4px;
    margin: 0;
    padding: 0;
    list-style: none;
    min-width: 0;
  }

  .tasks li,
  .notes li {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  .title {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: var(--font-size-body);
  }

  .done {
    appearance: none;
    border: 1px solid var(--color-border);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    inline-size: 22px;
    block-size: 22px;
    flex: none;
    border-radius: 999px;
    background: transparent;
    color: var(--color-ink-subtle);
    cursor: pointer;
  }

  .done:hover {
    background: var(--color-raised);
    color: var(--color-ink);
  }

  .note {
    appearance: none;
    border: 0;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 2px 0;
    background: transparent;
    color: var(--color-ink);
    font: inherit;
    cursor: default;
    min-width: 0;
    flex: 1 1 auto;
  }

  .note:hover .title {
    text-decoration: underline;
  }

  .done:focus-visible,
  .note:focus-visible {
    outline: 2px solid var(--color-ring);
    outline-offset: 2px;
  }

  .add {
    display: flex;
    gap: 6px;
    min-width: 0;
  }

  .add input {
    flex: 1 1 auto;
    min-width: 0;
    box-sizing: border-box;
  }

  .add :global(button) {
    flex: none;
    white-space: nowrap;
  }
</style>
