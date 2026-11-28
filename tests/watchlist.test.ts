import { describe, expect, it } from "vitest";
import {
  addWatchItem,
  parseWatchlist,
  removeWatchItem,
  serializeWatchlist,
  watchStatus,
  type WatchItem,
} from "@/lib/watchlist";

const item = (overrides: Partial<WatchItem> = {}): WatchItem => ({
  id: "a1",
  code: "JPY",
  target: 4.8,
  note: "Osaka trip",
  createdAt: "2026-11-28T00:00:00.000Z",
  ...overrides,
});

describe("parseWatchlist", () => {
  it("returns an empty list for empty or broken storage", () => {
    expect(parseWatchlist(null)).toEqual([]);
    expect(parseWatchlist("not json")).toEqual([]);
    expect(parseWatchlist("{}")).toEqual([]);
    expect(parseWatchlist("[]")).toEqual([]);
  });

  it("keeps valid rows and drops invalid ones", () => {
    const raw = JSON.stringify([
      { id: "1", code: "jpy", target: 4.8, note: "Japan", createdAt: "2026-01-01" },
      { id: "2", code: "XYZ", target: 4.8 },
      { id: "3", code: "USD", target: 0 },
      { id: "4", code: "USD", target: "7.7" },
      null,
      "nope",
    ]);
    const parsed = parseWatchlist(raw);
    expect(parsed).toHaveLength(2);
    expect(parsed[0]).toMatchObject({ code: "JPY", target: 4.8, note: "Japan" });
    expect(parsed[1]).toMatchObject({ code: "USD", target: 7.7 });
  });

  it("round-trips through serialization", () => {
    const list = [item(), item({ id: "b2", code: "GBP", target: 10.2, note: "" })];
    expect(parseWatchlist(serializeWatchlist(list))).toEqual(list);
  });

  it("caps long notes", () => {
    const raw = JSON.stringify([{ code: "JPY", target: 4.8, note: "x".repeat(300) }]);
    expect(parseWatchlist(raw)[0].note).toHaveLength(140);
  });
});

describe("watchlist edits", () => {
  it("adds newest first and de-duplicates by id", () => {
    const list = addWatchItem([], item());
    const next = addWatchItem(list, item({ target: 4.7 }));
    expect(next).toHaveLength(1);
    expect(next[0].target).toBe(4.7);
  });

  it("removes by id without touching the original", () => {
    const list = [item(), item({ id: "b2", code: "USD", target: 7.7 })];
    const next = removeWatchItem(list, "a1");
    expect(next.map((entry) => entry.id)).toEqual(["b2"]);
    expect(list).toHaveLength(2);
  });
});

describe("watchStatus", () => {
  it("flags a hit when today's quote is at or below target", () => {
    expect(watchStatus(4.7, 4.8)).toEqual({ hit: true, gapPct: expect.closeTo(-2.0833, 3) });
    expect(watchStatus(4.8, 4.8).hit).toBe(true);
  });

  it("reports the gap when the quote is above target", () => {
    const status = watchStatus(5.0, 4.8);
    expect(status.hit).toBe(false);
    expect(status.gapPct).toBeCloseTo(4.1667, 3);
  });

  it("is safe with missing values", () => {
    expect(watchStatus(null, 4.8)).toEqual({ hit: false, gapPct: null });
    expect(watchStatus(4.7, 0)).toEqual({ hit: false, gapPct: null });
  });
});
