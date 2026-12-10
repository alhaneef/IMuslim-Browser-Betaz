import { beforeEach, describe, expect, it, vi } from "vitest";
import type { RecitationTrack } from "$shared/islamic";
import { loadRecitation } from "$shared/islamic";
import { recitationPlayer, setRecitationMedia } from "../lib/recitation-player.svelte";

vi.mock("$shared/islamic", () => ({ loadRecitation: vi.fn() }));

const track = (ayah: number): RecitationTrack => ({
  surah: 1,
  ayah,
  file: `audio/00100${ayah}.mp3`,
  url: "bundled",
});

type FakeMedia = {
  src: string;
  onended: (() => void) | null;
  onerror: (() => void) | null;
  play: ReturnType<typeof vi.fn<() => Promise<void>>>;
  pause: ReturnType<typeof vi.fn<() => void>>;
};

const played = async (condition: () => boolean) => vi.waitFor(condition);

const neverVerified = () => vi.mocked(loadRecitation).mockRejectedValue(new Error("unverified"));

describe("the recitation player", () => {
  let media: FakeMedia;

  beforeEach(() => {
    setRecitationMedia(null);
    vi.mocked(loadRecitation).mockReset();
    vi.mocked(loadRecitation).mockResolvedValue(new ArrayBuffer(8));
    // Node has no blob registry; the player only asks for an address.
    (URL as unknown as { createObjectURL: (blob: Blob) => string }).createObjectURL = vi.fn(
      () => "blob:recitation",
    );
    (URL as unknown as { revokeObjectURL: (url: string) => void }).revokeObjectURL = vi.fn();
    media = {
      src: "",
      onended: null,
      onerror: null,
      play: vi.fn(async () => {}),
      pause: vi.fn(),
    };
    setRecitationMedia(() => media);
    recitationPlayer.stop();
  });

  it("plays one ayah through the injected media element", async () => {
    recitationPlayer.toggle(track(1));
    await played(() => recitationPlayer.playing() && media.src === "blob:recitation");
    expect(recitationPlayer.current()?.ayah).toBe(1);
    expect(media.play).toHaveBeenCalled();
  });

  it("pauses and resumes the same ayah without reading the file again", async () => {
    recitationPlayer.toggle(track(3));
    await played(() => recitationPlayer.playing());
    recitationPlayer.toggle(track(3));
    expect(recitationPlayer.playing()).toBe(false);
    expect(media.pause).toHaveBeenCalled();
    recitationPlayer.toggle(track(3));
    await played(() => recitationPlayer.playing());
    expect(loadRecitation).toHaveBeenCalledTimes(1);
  });

  it("switches to another ayah when its button is pressed", async () => {
    recitationPlayer.toggle(track(1));
    await played(() => recitationPlayer.playing());
    recitationPlayer.toggle(track(2));
    await played(() => recitationPlayer.current()?.ayah === 2 && recitationPlayer.playing());
    expect(loadRecitation).toHaveBeenLastCalledWith(track(2));
  });

  it("plays a surah in order, and ends in silence", async () => {
    const surah = [track(1), track(2), track(3)];
    recitationPlayer.sequence(surah);
    await played(() => recitationPlayer.current()?.ayah === 1 && recitationPlayer.playing());
    media.onended?.();
    await played(() => recitationPlayer.current()?.ayah === 2);
    media.onended?.();
    await played(() => recitationPlayer.current()?.ayah === 3);
    media.onended?.();
    await played(() => recitationPlayer.current() === null);
    expect(recitationPlayer.playing()).toBe(false);
  });

  it("pressing a running sequence puts it away", async () => {
    recitationPlayer.sequence([track(1), track(2)]);
    await played(() => recitationPlayer.playing());
    recitationPlayer.sequence([track(1), track(2)]);
    expect(recitationPlayer.current()).toBeNull();
    expect(recitationPlayer.playing()).toBe(false);
    expect(media.pause).toHaveBeenCalled();
  });

  it("degrades to the unavailable notice when a file will not verify", async () => {
    neverVerified();
    recitationPlayer.toggle(track(5));
    await played(() => recitationPlayer.unavailable());
    expect(recitationPlayer.playing()).toBe(false);
    expect(recitationPlayer.current()?.ayah).toBe(5);
    expect(media.play).not.toHaveBeenCalled();
  });

  it("stops everything when stop is pressed", async () => {
    recitationPlayer.toggle(track(6));
    await played(() => recitationPlayer.playing());
    recitationPlayer.stop();
    expect(recitationPlayer.current()).toBeNull();
    expect(recitationPlayer.playing()).toBe(false);
    expect(recitationPlayer.unavailable()).toBe(false);
    expect(media.pause).toHaveBeenCalled();
  });
});
