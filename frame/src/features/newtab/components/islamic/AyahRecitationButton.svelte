<script lang="ts">
  import Icon from "$shared/ui/Icon";
  import { PauseIcon, PlayIcon } from "@hugeicons/core-free-icons";
  import * as m from "$shared/i18n/messages";
  import type { RecitationTrack } from "$shared/islamic";
  import { recitationPlayer } from "../../lib/recitation-player.svelte";

  let { track }: { track: RecitationTrack } = $props();

  const active = $derived(recitationPlayer.current()?.file === track.file);
  const playing = $derived(active && recitationPlayer.playing());
</script>

<button
  type="button"
  class="ayah-play"
  class:active
  onclick={() => recitationPlayer.toggle(track)}
  aria-pressed={active}
  aria-label={playing
    ? m.islamic_pause_ayah({ ayah: track.ayah })
    : m.islamic_play_ayah({ ayah: track.ayah })}
>
  <Icon icon={playing ? PauseIcon : PlayIcon} size={14} />
</button>

<style>
  .ayah-play {
    appearance: none;
    border: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    inline-size: 26px;
    block-size: 26px;
    flex: none;
    border-radius: 999px;
    background: var(--color-raised);
    color: var(--color-ink);
    cursor: pointer;
    transition:
      background-color var(--motion-instant) var(--ease-smooth),
      color var(--motion-instant) var(--ease-smooth);
  }

  .ayah-play:hover {
    background: var(--color-accent-soft);
    color: var(--color-on-accent);
  }

  .ayah-play.active {
    background: var(--color-accent);
    color: var(--color-on-accent);
  }

  .ayah-play:focus-visible {
    outline: 2px solid var(--color-ring);
    outline-offset: 2px;
  }
</style>
