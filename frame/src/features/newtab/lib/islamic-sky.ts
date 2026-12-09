/** Where the sky's adhkar may drift. The sky band carries the wordmark and
 *  the clock, and nothing may ever cover them (Core Working Protocol 5.3):
 *  the tracks are computed from the same layout boxes the page is placed
 *  with, so a phrase can only ever travel where the page has left open. */

import type { Box } from "./layout";

export type Track = {
  /** The band the phrase drifts across, in the page's own pixels. */
  x0: number;
  x1: number;
  y: number;
  /** The seconds a crossing takes. */
  duration: number;
  /** Seconds into the crossing this track starts from. */
  delay: number;
};

const MIN_BAND = 120;
const PHRASE_HEIGHT = 44;
const EDGE = 24;

/** True when two boxes overlap. Used by the tests as the contract: no track
 *  band may ever meet the wordmark, the clock or the notch. */
export function overlap(a: Box, b: Box): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** Drift tracks across the sky's open sides. The wordmark and the clock line
 *  hold the middle; the phrases walk the flanks between the notch's foot and
 *  the horizon, higher on a tall page, and never lower than the horizon. */
export function skyTracks(
  width: number,
  height: number,
  mark: Box,
  when: number | null,
  horizon: number,
  count = 3,
): Track[] {
  if (width < MIN_BAND * 2 + mark.w || height < 320) return [];
  const top = mark.y + mark.h + (when === null ? 8 : PHRASE_HEIGHT);
  const band = Math.max(MIN_BAND, Math.min(top + PHRASE_HEIGHT, horizon - PHRASE_HEIGHT) - top);
  if (band < MIN_BAND) return [];
  const y = top + band / 2 - PHRASE_HEIGHT / 2;
  const left = { x0: EDGE, x1: mark.x - MIN_BAND };
  const right = { x0: mark.x + mark.w + MIN_BAND, x1: width - EDGE };
  const sides = [left, right].filter((side) => side.x1 - side.x0 >= MIN_BAND);
  if (sides.length === 0) return [];
  const tracks: Track[] = [];
  for (let i = 0; i < count; i += 1) {
    const side = sides[i % sides.length];
    if (!side) continue;
    tracks.push({
      x0: side.x0,
      x1: side.x1,
      y,
      duration: 46 + (i % 3) * 12,
      delay: i * 15,
    });
  }
  return tracks;
}
