<script lang="ts">
  import Icon from "$shared/ui/Icon";
  import { PauseIcon, PlayIcon, StopIcon } from "@hugeicons/core-free-icons";
  import * as m from "$shared/i18n/messages";
  import { RECITATION_ATTRIBUTION, type RecitationTrack } from "$shared/islamic";
  import { recitationPlayer } from "../../lib/recitation-player.svelte";

  /** The page's ayat the bundle carries, in reading order. */
  let { tracks }: { tracks: RecitationTrack[] } = $props();

  /** Whether the sequence drawn here is the one sounding: the bar's own
   *  play button is its toggle, and the stop button stands only while it
   *  runs. */
  const running = $derived.by(() => {
    const current = recitationPlayer.current();
    return current !== null && tracks.some((track) => track.file === current.file);
  });
  const playing = $derived(running && recitationPlayer.playing());
  const unavailable = $derived(running && recitationPlayer.unavailable());
</script>

<div class="bar" role="group" aria-label={m.islamic_recitation()}>
  <button
    type="button"
    class="go"
    aria-pressed={running}
    onclick={() => (running ? recitationPlayer.stop() : recitationPlayer.sequence(tracks))}
  >
    <Icon icon={playing ? PauseIcon : PlayIcon} size={14} />
    {m.islamic_recite_surah()}
  </button>
  {#if running && !playing}
    <button
      type="button"
      class="go"
      onclick={() => recitationPlayer.stop()}
      aria-label={m.islamic_recitation_stop()}
    >
      <Icon icon={StopIcon} size={14} />
      {m.islamic_recitation_stop()}
    </button>
  {/if}
  <span class="attr"
    >{m.islamic_recitation_attribution({
      reciter: RECITATION_ATTRIBUTION.reciter,
      source: RECITATION_ATTRIBUTION.source,
      bitrate: RECITATION_ATTRIBUTION.bitrate,
    })}</span
  >
  {#if unavailable}
    <span class="unavailable" role="status">{m.islamic_recitation_unavailable()}</span>
  {/if}
</div>

<style>
  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    padding: 6px 10px;
    border-radius: var(--radius-inset);
    background: var(--sky-card, var(--color-card));
    box-shadow: 0 0 0 1px var(--sky-card-rim, var(--color-border));
    min-width: 0;
  }

  .go {
    appearance: none;
    border: 0;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: 999px;
    background: var(--color-raised);
    color: var(--color-ink);
    font: inherit;
    font-size: var(--font-size-caption);
    cursor: pointer;
    white-space: nowrap;
    transition:
      background-color var(--motion-instant) var(--ease-smooth),
      color var(--motion-instant) var(--ease-smooth);
  }

  .go:hover {
    background: var(--color-accent);
    color: var(--color-on-accent);
  }

  .go:focus-visible {
    outline: 2px solid var(--color-ring);
    outline-offset: 2px;
  }

  .attr {
    color: var(--color-ink-subtle);
    font-size: var(--font-size-caption);
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .unavailable {
    color: var(--color-ink-subtle);
    font-size: var(--font-size-caption);
    min-width: 100%;
  }
</style>
