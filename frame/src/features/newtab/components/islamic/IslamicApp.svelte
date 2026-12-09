<script lang="ts">
  import * as m from "$shared/i18n/messages";
  import IconButton from "$shared/ui/IconButton";
  import SegmentedControl from "$shared/ui/SegmentedControl";
  import { CancelIcon } from "@hugeicons/core-free-icons";
  import { type IslamicKind } from "../../lib/islamic-apps";

  let {
    kind: opened,
    onclose,
  }: {
    /** The section the page opened the surface on. */
    kind: IslamicKind;
    /** Closes the app surface back to the dashboard. */
    onclose: () => void;
  } = $props();

  /** The section showing; the surface owns it while it stands. The page
   *  opens it once, so the initial value is the one it means. */
  // svelte-ignore state_referenced_locally
  let kind = $state<IslamicKind>(opened);

  let body = $state<HTMLElement>();

  $effect(() => {
    body?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onclose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const sections = [
    { value: "quran", label: m.islamic_quran() },
    { value: "hadith", label: m.islamic_hadith() },
    { value: "adhkar", label: m.islamic_adhkar() },
    { value: "solah", label: m.islamic_solah() },
    { value: "calendar", label: m.islamic_calendar() },
    { value: "noor", label: m.islamic_noor() },
  ] as const;

  const load = (k: IslamicKind) =>
    ({
      quran: () => import("./QuranView.svelte"),
      hadith: () => import("./HadithView.svelte"),
      adhkar: () => import("./AdhkarView.svelte"),
      solah: () => import("./SolahView.svelte"),
      calendar: () => import("./CalendarView.svelte"),
      noor: () => import("./NoorView.svelte"),
    })[k]();
</script>

<div class="app" bind:this={body} tabindex="-1" role="region" aria-label={m.islamic_apps()}>
  <header class="bar">
    <SegmentedControl bind:value={kind} label={m.islamic_sections()} options={[...sections]} />
    <IconButton icon={CancelIcon} label={m.islamic_close()} onclick={onclose} />
  </header>
  <div class="view">
    {#await load(kind)}
      <p class="pending">{m.islamic_loading()}</p>
    {:then component}
      {@const View = component.default}
      <View />
    {:catch}
      <p class="pending">{m.islamic_corpus_unavailable()}</p>
    {/await}
  </div>
</div>

<style>
  .app {
    position: absolute;
    inset: 0;
    display: grid;
    grid-template-rows: auto 1fr;
    gap: 12px;
    padding: clamp(12px, 3cqw, 32px);
    padding-block-start: max(calc(clamp(12px, 3cqw, 32px)), 56px);
    background: var(--color-chrome);
    overflow: auto;
    outline: none;
  }

  .bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    min-width: 0;
  }

  .view {
    min-width: 0;
    max-inline-size: 980px;
    margin-inline: auto;
    inline-size: 100%;
  }

  .pending {
    color: var(--color-ink-subtle);
    text-align: center;
    padding: 24px;
  }
</style>
