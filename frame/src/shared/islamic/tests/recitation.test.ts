import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  BISMILLAH_TRACK,
  BUNDLED_RECITATION,
  RECITATION_ATTRIBUTION,
  bundledRecitationFor,
  disposeRecitations,
  loadRecitation,
} from "../recitation";

const sha256hex = async (bytes: ArrayBuffer): Promise<string> => {
  const view = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return [...view].map((byte) => byte.toString(16).padStart(2, "0")).join("");
};

/** The bytes a stubbed bundle carries: real ones for the files the tests
 *  trust, and one the manifest refuses. */
const good = new Uint8Array([0x49, 0x44, 0x33, 0x04, 0x00, 0x00, 0x00, 0x00, 0x1f, 0x76]).buffer;
const alsoGood = new Uint8Array([0x49, 0x44, 0x33, 0x04, 0x00, 0x00, 0x00, 0x01, 0x2c, 0x19])
  .buffer;

const trackFor = (ayah: number) => bundledRecitationFor(1, ayah)!;

describe("the bundled recitation", () => {
  it("carries Surah al-Fatihah and nothing more", () => {
    expect(BUNDLED_RECITATION).toHaveLength(7);
    expect(BUNDLED_RECITATION.map((track) => track.ayah)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    for (const track of BUNDLED_RECITATION) expect(track.surah).toBe(1);
    expect(BUNDLED_RECITATION[0]!.file).toBe("audio/001001.mp3");
    expect(BUNDLED_RECITATION[6]!.file).toBe("audio/001007.mp3");
  });

  it("names the Basmalah, who recites it and from where", () => {
    expect(BISMILLAH_TRACK).toEqual({
      surah: 1,
      ayah: 1,
      file: "audio/001001.mp3",
      url: expect.any(String),
    });
    expect(RECITATION_ATTRIBUTION.reciter).toBe("Mishary Rashid al-Afasy");
    expect(RECITATION_ATTRIBUTION.source).toBe("everyayah.com");
    expect(RECITATION_ATTRIBUTION.bitrate).toBe("128 kbps");
  });

  it("answers a bundled ayah and refuses one the bundle does not carry", () => {
    expect(bundledRecitationFor(1, 4)?.file).toBe("audio/001004.mp3");
    expect(bundledRecitationFor(2, 255)).toBeNull();
    expect(bundledRecitationFor(1, 8)).toBeNull();
  });
});

describe("loadRecitation", () => {
  beforeEach(() => {
    disposeRecitations();
    const manifest = {
      v: 1,
      sha256: {
        "audio/001001.mp3": "",
        "audio/001002.mp3": "0".repeat(64),
        "quran.json": "70d93109c7d708e35ba9401cb201d8c0a7f37be2d98c88ad6bb54ee095c7bb8e",
      },
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL) => {
        const href = String(input);
        if (href.endsWith("integrity.json")) return { ok: true, json: async () => manifest };
        const file = href.split("/").at(-1) ?? "";
        if (file === "001001.mp3") return { ok: true, arrayBuffer: async () => good };
        if (file === "001002.mp3") return { ok: true, arrayBuffer: async () => alsoGood };
        return { ok: false, status: 404 };
      }),
    );
    // The digests are computed here, from the very bytes the stub serves, so
    // the manifest answers for exactly what the bundle carries.
    return sha256hex(good).then((digest) => {
      (manifest.sha256 as Record<string, string>)["audio/001001.mp3"] = digest;
    });
  });

  it("plays verified bytes, and keeps them verified", async () => {
    const bytes = await loadRecitation(trackFor(1));
    expect(new Uint8Array(bytes)).toEqual(new Uint8Array(good));
  });

  it("fails closed when the manifest has no entry for a file", async () => {
    const track = { surah: 2, ayah: 255, file: "audio/002255.mp3", url: "nowhere" };
    await expect(loadRecitation(track)).rejects.toThrow(/no entry for/);
  });

  it("fails closed on a digest that does not match", async () => {
    await expect(loadRecitation(trackFor(2))).rejects.toThrow(/integrity mismatch/);
  });

  it("lets the verified bytes go when the player is put away", async () => {
    await loadRecitation(trackFor(1));
    disposeRecitations();
    const fetch = vi.mocked(globalThis.fetch);
    await loadRecitation(trackFor(1));
    expect(fetch.mock.calls.filter((call) => String(call[0]).endsWith("001001.mp3"))).toHaveLength(
      2,
    );
  });
});
