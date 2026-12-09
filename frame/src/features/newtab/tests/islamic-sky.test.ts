import { describe, expect, it } from "vitest";
import { overlap, skyTracks } from "../lib/islamic-sky";
import { layout } from "../lib/layout";

describe("skyTracks", () => {
  // The contract under the protocol: the sky's adhkar may never meet the
  // wordmark, the clock or the notch, at any size the page takes.
  const sizes: [number, number][] = [
    [360, 560],
    [640, 700],
    [768, 800],
    [1024, 700],
    [1280, 860],
    [1440, 900],
    [1920, 1080],
    [2560, 1300],
  ];

  it("never lays a phrase over the name, the clock or the notch", () => {
    for (const [width, height] of sizes) {
      const page = layout(width, height, { controls: [32, 32], clock: true });
      const tracks = skyTracks(width, height, page.mark, page.when, page.horizon);
      const reserved = [page.mark, { x: 0, y: page.notch.height, w: width, h: 1 }];
      if (page.when !== null) {
        reserved.push({ x: 0, y: page.when, w: width, h: 20 });
      }
      for (const track of tracks) {
        for (const box of reserved) {
          const phrase = {
            x: Math.min(track.x0, track.x1),
            y: track.y,
            w: Math.abs(track.x1 - track.x0),
            h: 44,
          };
          expect(overlap(phrase, box), `${width}x${height} track ${track.x0}-${track.x1}`).toBe(
            false,
          );
        }
        expect(track.y).toBeLessThan(page.horizon);
      }
    }
  });

  it("keeps every phrase above the horizon on a short page", () => {
    const page = layout(360, 560, { controls: [32], clock: true });
    const tracks = skyTracks(360, 560, page.mark, page.when, page.horizon);
    for (const track of tracks) {
      expect(track.y + 44).toBeLessThanOrEqual(560);
    }
  });

  it("gives up before it would crowd a small page", () => {
    expect(skyTracks(300, 300, { x: 100, y: 20, w: 100, h: 40 }, 70, 180)).toEqual([]);
  });

  it("caps the count at what was asked for", () => {
    const page = layout(1600, 900, { controls: [32, 32], clock: true });
    const tracks = skyTracks(1600, 900, page.mark, page.when, page.horizon, 5);
    expect(tracks.length).toBeLessThanOrEqual(5);
  });
});
