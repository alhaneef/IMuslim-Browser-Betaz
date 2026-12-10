/** The recitation player: one media element for the whole page, fed only
 *  bytes the integrity manifest has verified. A button toggles one ayah; a
 *  bar plays a surah in order; a file that will not verify degrades to an
 *  honest unavailable notice, never to unverified audio. The media element
 *  is injected — the page's own `Audio` in the browser, an answerable double
 *  in the tests. */

import { loadRecitation, type RecitationTrack } from "$shared/islamic";

/** What the player needs of a media element, and no more. The handlers wear
 *  the media element's own signatures, so the page's `Audio` satisfies this
 *  without dressing up. */
export type RecitationMedia = {
  src: string;
  onended: ((event: Event) => void) | null;
  onerror:
    | ((
        event: Event | string,
        source?: string,
        line?: number,
        column?: number,
        error?: Error,
      ) => void)
    | null;
  play(): Promise<void> | void;
  pause(): void;
};

let createMedia: (() => RecitationMedia) | null = null;

/** Answers for the browser: called once, the first time something plays.
 *  Null brings the page's own `Audio` back. */
export function setRecitationMedia(create: (() => RecitationMedia) | null): void {
  createMedia = create;
  media = null;
}

let media: RecitationMedia | null = null;

/** The page's own `Audio`, narrowed to what the player touches: an element
 *  carries handlers typed for events, so it is read through this adapter. */
function defaultMedia(): RecitationMedia {
  const audio = new Audio();
  return {
    get src() {
      return audio.src;
    },
    set src(next: string) {
      audio.src = next;
    },
    get onended() {
      return audio.onended;
    },
    set onended(next: ((event: Event) => void) | null) {
      audio.onended = next;
    },
    get onerror() {
      return audio.onerror;
    },
    set onerror(
      next:
        | ((
            event: Event | string,
            source?: string,
            line?: number,
            column?: number,
            error?: Error,
          ) => void)
        | null,
    ) {
      audio.onerror = next;
    },
    play: () => audio.play(),
    pause: () => audio.pause(),
  };
}

function element(): RecitationMedia {
  if (media === null) media = createMedia ? createMedia() : defaultMedia();
  return media;
}

let url: string | null = null;
let queue: RecitationTrack[] = [];
let position = -1;
/** Grows on every request, so a slow load answered late never overrides a
 *  newer one. */
let epoch = 0;

let currentTrack = $state.raw<RecitationTrack | null>(null);
let playing = $state(false);
let unavailable = $state(false);

function revoke(): void {
  if (url === null) return;
  URL.revokeObjectURL(url);
  url = null;
}

function stopAll(): void {
  epoch += 1;
  const el = media;
  if (el) {
    el.onended = null;
    el.onerror = null;
    el.pause();
  }
  revoke();
  queue = [];
  position = -1;
  currentTrack = null;
  playing = false;
  unavailable = false;
}

/** The next ayah of a running sequence, or silence when the surah ends. */
function advance(): void {
  const next = queue[position + 1];
  if (next === undefined) {
    stopAll();
    return;
  }
  position += 1;
  void play(next);
}

async function play(track: RecitationTrack): Promise<void> {
  const mine = ++epoch;
  const el = element();
  el.onended = null;
  el.onerror = null;
  el.pause();
  let bytes: ArrayBuffer;
  try {
    bytes = await loadRecitation(track);
  } catch {
    // Fail closed: an unverifiable file is not played, and the notice says
    // exactly that.
    if (mine !== epoch) return;
    currentTrack = track;
    playing = false;
    unavailable = true;
    return;
  }
  if (mine !== epoch) return;
  revoke();
  url = URL.createObjectURL(new Blob([bytes], { type: "audio/mpeg" }));
  currentTrack = track;
  unavailable = false;
  el.src = url;
  el.onended = () => {
    if (mine !== epoch) return;
    playing = false;
    advance();
  };
  el.onerror = () => {
    if (mine !== epoch) return;
    playing = false;
    unavailable = true;
  };
  try {
    await el.play();
  } catch {
    // An autoplay policy that refuses the sound is not a broken file: the
    // button simply stays at rest until the person presses it again.
    if (mine !== epoch) return;
    playing = false;
    return;
  }
  if (mine !== epoch) return;
  playing = true;
}

export const recitationPlayer = {
  /** The track drawn or playing, or null when the player is at rest. */
  current: (): RecitationTrack | null => currentTrack,
  playing: (): boolean => playing,
  /** True when a file could not be verified, or could not be read: the
   *  surface shows the unavailable notice. */
  unavailable: (): boolean => unavailable,
  /** Per-ayah toggle: pressing the playing ayah pauses it, pressing a
   *  paused one resumes it, pressing another switches to it. */
  toggle: (track: RecitationTrack): void => {
    if (currentTrack?.file === track.file) {
      if (playing) {
        playing = false;
        element().pause();
        return;
      }
      if (!unavailable) {
        Promise.resolve(element().play()).then(
          () => (playing = true),
          () => (playing = false),
        );
        return;
      }
    }
    queue = [];
    position = -1;
    void play(track);
  },
  /** A surah in order: plays from the first track, each ayah following the
   *  one before it. Pressing it while it runs puts it away. */
  sequence: (tracks: readonly RecitationTrack[]): void => {
    if (tracks.length === 0) return;
    if (playing && queue.length > 0 && currentTrack !== null) {
      const here = queue.findIndex((track) => track.file === currentTrack?.file);
      if (here >= 0 && queue[here]!.file === tracks[position]?.file) {
        stopAll();
        return;
      }
    }
    queue = [...tracks];
    position = 0;
    void play(queue[0]!);
  },
  /** Stops everything, whatever was playing. */
  stop: (): void => {
    stopAll();
  },
};
