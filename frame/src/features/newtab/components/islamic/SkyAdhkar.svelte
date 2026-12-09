<script lang="ts">
  import * as m from "$shared/i18n/messages";
  import { loadAdhkar, type AdhkarRef } from "$shared/islamic";
  import { reducedMotion } from "$shared/lib/motion";
  import { skyTracks } from "../../lib/islamic-sky";
  import { seededDraw, skyAdhkarSequence, type AdhkarText } from "$shared/islamic";

  /** The page's own boxes, from the same layout the page is placed with. */
  let {
    width,
    height,
    mark,
    when,
    horizon,
  }: {
    width: number;
    height: number;
    mark: { x: number; y: number; w: number; h: number };
    when: number | null;
    horizon: number;
  } = $props();

  let phrases = $state<AdhkarRef[]>([]);
  let night = $state(false);
  // The tracks come from the same layout the page is placed with.
  let tracks = $derived(skyTracks(width, height, mark, when, horizon));

  $effect(() => {
    const hour = new Date().getHours();
    night = hour >= 19 || hour < 5;
  });

  // The kind is read synchronously so the sky re-draws when day turns to
  // night; the corpus loader memoizes, so the re-draw costs nothing.
  $effect(() => {
    const kind = night ? "night" : "day";
    const draw = seededDraw(Date.now() % 9973);
    let live = true;
    void loadAdhkar().then(
      (adhkar: AdhkarText) => {
        if (!live) return;
        phrases = skyAdhkarSequence(adhkar, kind, draw);
      },
      () => {},
    );
    return () => {
      live = false;
    };
  });
</script>

{#if tracks.length > 0 && phrases.length > 0}
  <div class="sky-adhkar" aria-hidden="true">
    {#each tracks as track, index (track.delay)}
      {@const phrase = phrases[index % phrases.length]}
      {@const towardMark = track.x1 < mark.x + mark.w / 2}
      {#if phrase}
        <span
          class="phrase"
          class:still={reducedMotion()}
          lang="ar"
          dir="rtl"
          style:top={`${track.y}px`}
          style:animation-duration={`${track.duration}s`}
          style:animation-delay={`-${track.delay}s`}
          style:inset-inline-start={`${track.x0}px`}
          style:--drift={`${towardMark ? -(track.x1 - track.x0) : track.x1 - track.x0}px`}
        >
          {phrase.text}
        </span>
      {/if}
    {/each}
  </div>
{:else if tracks.length > 0}
  <span class="visually-hidden">{m.islamic_sky_adhkar()}</span>
{/if}

<style>
  .sky-adhkar {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 1;
  }

  .phrase {
    position: absolute;
    max-inline-size: min(220px, 26cqw);
    font-size: clamp(0.9rem, 0.8rem + 0.5vw, 1.25rem);
    line-height: 1.8;
    text-align: center;
    color: var(--sky-ink);
    opacity: 0.38;
    white-space: pre-wrap;
    animation: drift linear infinite alternate;
  }

  .phrase.still {
    animation: none;
    opacity: 0.3;
  }

  @keyframes drift {
    from {
      transform: translateX(calc(-1 * var(--drift)));
    }

    to {
      transform: translateX(var(--drift));
    }
  }

  .visually-hidden {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  @media (prefers-reduced-motion: reduce) {
    .phrase {
      animation: none;
    }
  }
</style>
