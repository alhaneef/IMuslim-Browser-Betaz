import { describe, expect, it } from "vitest";
import {
  MUSHAF_PAGES,
  azmEscalation,
  nextPages,
  overallProgress,
  pagesReadOn,
  remainingToday,
  scheduledPagesPerDay,
  sessionsForDay,
  type KhatmahLogEntry,
  type KhatmahPlan,
} from "../khatmah";

const plan: KhatmahPlan = {
  pagesPerSession: 4,
  morning: true,
  evening: true,
  newtab: true,
  azm: true,
};

const log: KhatmahLogEntry[] = [
  { day: "1448-06-29", session: "morning", pages: 4 },
  { day: "1448-06-28", session: "evening", pages: 4 },
];

describe("scheduledPagesPerDay", () => {
  it("adds the sessions the plan keeps", () => {
    expect(scheduledPagesPerDay(plan)).toBe(8);
  });

  it("carries nothing when no session is kept", () => {
    const rest = { ...plan, morning: false, evening: false };
    expect(scheduledPagesPerDay(rest)).toBe(0);
  });
});

describe("pagesReadOn and remainingToday", () => {
  it("counts only the day's own pages", () => {
    expect(pagesReadOn(log, "1448-06-29")).toBe(4);
    expect(pagesReadOn(log, "1448-06-30")).toBe(0);
  });

  it("leaves the day's remainder, never below zero", () => {
    expect(remainingToday(plan, log, "1448-06-29")).toBe(4);
    const full: KhatmahLogEntry[] = [
      { day: "1448-06-29", session: "morning", pages: 10 },
      { day: "1448-06-29", session: "evening", pages: 10 },
    ];
    expect(remainingToday(plan, full, "1448-06-29")).toBe(0);
  });
});

describe("nextPages", () => {
  it("walks forward through the mushaf", () => {
    expect(nextPages(10, 3)).toEqual([10, 11, 12]);
  });

  it("wraps the six hundred and fourth page back to the first", () => {
    expect(nextPages(MUSHAF_PAGES, 2)).toEqual([MUSHAF_PAGES, 1]);
  });

  it("pins a page outside the book into the book", () => {
    expect(nextPages(0, 1)).toEqual([1]);
    expect(nextPages(9999, 1)).toEqual([MUSHAF_PAGES]);
  });
});

describe("overallProgress", () => {
  it("measures the current pass, wrapping at the mushaf's end", () => {
    const midPass: KhatmahLogEntry[] = [{ day: "d", session: "morning", pages: 302 }];
    expect(overallProgress(midPass)).toEqual({ pages: 302, percent: 50 });
    const wrapped: KhatmahLogEntry[] = [{ day: "d", session: "morning", pages: MUSHAF_PAGES + 4 }];
    expect(overallProgress(wrapped)).toEqual({ pages: 4, percent: 0.7 });
  });
});

describe("azmEscalation", () => {
  it("holds the chip early, raises the toast midday, and calls late", () => {
    expect(azmEscalation(4, 200)).toBe("chip");
    expect(azmEscalation(4, 600)).toBe("toast");
    expect(azmEscalation(4, 1100)).toBe("notification");
  });

  it("goes quiet once the day's pages are done", () => {
    expect(azmEscalation(0, 1100)).toBe("none");
  });
});

describe("sessionsForDay", () => {
  it("lists the sessions in the order they are owed", () => {
    expect(sessionsForDay(plan)).toEqual(["morning", "evening"]);
    const newtabOnly: KhatmahPlan = { ...plan, morning: false, evening: false };
    expect(sessionsForDay(newtabOnly)).toEqual([]);
  });
});
