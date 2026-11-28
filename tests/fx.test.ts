import { describe, expect, it } from "vitest";
import { CURRENCIES } from "@/lib/currencies";
import {
  changePercent,
  compareChannels,
  describeValues,
  fromHkd,
  percentileBand,
  percentileRank,
  scaledRate,
  summarizeSeries,
  toHkd,
  valueAtOrBefore,
} from "@/lib/fx";
import type { DailyRow } from "@/lib/types";

const rows: DailyRow[] = [
  { date: "2026-10-31", rates: { JPY: 0.049745, USD: 7.8455, KRW: 0.005881 }, neeri: 100.0 },
  { date: "2026-10-30", rates: { JPY: 0.049755, USD: 7.846, KRW: 0.00588 }, neeri: 100.8 },
  { date: "2026-10-29", rates: { JPY: 0.049695, USD: 7.847 }, neeri: 100.1 },
  { date: "2026-09-30", rates: { JPY: 0.0521, USD: 7.81 }, neeri: 99.2 },
  { date: "2026-08-01", rates: { USD: 7.8 }, neeri: 98.5 },
];

describe("FX conversion", () => {
  it("converts at HKD-per-unit mid rates both ways", () => {
    expect(toHkd(1000, 0.05)).toBeCloseTo(50, 10);
    expect(fromHkd(50, 0.05)).toBeCloseTo(1000, 10);
    expect(fromHkd(toHkd(1234.5, 0.0497), 0.0497)).toBeCloseTo(1234.5, 6);
  });

  it("scales rates into Hong Kong quote units", () => {
    expect(scaledRate(0.049745, CURRENCIES.JPY.unit)).toBeCloseTo(4.9745, 6);
    expect(scaledRate(0.005881, CURRENCIES.KRW.unit)).toBeCloseTo(5.881, 6);
    expect(scaledRate(0.00043285, CURRENCIES.IDR.unit)).toBeCloseTo(4.3285, 6);
    expect(scaledRate(7.8455, CURRENCIES.USD.unit)).toBeCloseTo(7.8455, 6);
  });

  it("returns NaN for unusable inputs instead of Infinity", () => {
    expect(Number.isNaN(toHkd(100, 0))).toBe(true);
    expect(Number.isNaN(toHkd(100, -1))).toBe(true);
    expect(Number.isNaN(fromHkd(Number.NaN, 0.05))).toBe(true);
  });
});

describe("changePercent", () => {
  it("computes signed percentage moves", () => {
    expect(changePercent(110, 100)).toBeCloseTo(10, 10);
    expect(changePercent(90, 100)).toBeCloseTo(-10, 10);
    expect(changePercent(100, 0)).toBeNull();
    expect(changePercent(Number.NaN, 100)).toBeNull();
  });
});

describe("valueAtOrBefore", () => {
  it("finds the first quote at or before the target date", () => {
    expect(valueAtOrBefore(rows, "JPY", "2026-10-01")).toBeCloseTo(0.0521, 8);
    expect(valueAtOrBefore(rows, "JPY", "2026-10-31")).toBeCloseTo(0.049745, 8);
  });

  it("skips days where the currency has no quote", () => {
    // Only USD exists on 2026-08-01; asking for KRW must not return null for earlier USD rows.
    expect(valueAtOrBefore(rows, "KRW", "2026-08-05")).toBeNull();
    expect(valueAtOrBefore(rows, "KRW", "2026-10-01")).toBeNull();
    expect(valueAtOrBefore(rows, "KRW", "2026-10-30")).toBeCloseTo(0.00588, 8);
  });
});

describe("percentileRank", () => {
  it("returns extremes and the middle", () => {
    const series = [1, 2, 3, 4, 5];
    expect(percentileRank(series, 1)).toBeCloseTo(10, 6);
    expect(percentileRank(series, 5)).toBeCloseTo(90, 6);
    expect(percentileRank(series, 3)).toBeCloseTo(50, 6);
  });

  it("handles duplicates and degenerate series", () => {
    expect(percentileRank([2, 2, 2], 2)).toBeCloseTo(50, 6);
    expect(percentileRank([2], 2)).toBe(50);
    expect(percentileRank([], 2)).toBeNull();
  });

  it("maps percentiles to bands", () => {
    expect(percentileBand(5)).toBe("low");
    expect(percentileBand(30)).toBe("low");
    expect(percentileBand(50)).toBe("mid");
    expect(percentileBand(70)).toBe("high");
    expect(percentileBand(null)).toBe("mid");
  });
});

describe("summarizeSeries", () => {
  it("builds an oldest-first window with stats and percentile", () => {
    const stats = summarizeSeries(rows, "JPY", 30);
    expect(stats.points.map((point) => point.date)).toEqual(["2026-10-29", "2026-10-30", "2026-10-31"]);
    expect(stats.current).toBeCloseTo(0.049745, 8);
    expect(stats.high).toBeCloseTo(0.049755, 8);
    expect(stats.low).toBeCloseTo(0.049695, 8);
    expect(stats.changePct).toBeCloseTo(((0.049745 - 0.049695) / 0.049695) * 100, 6);
    expect(stats.percentile).toBeGreaterThan(0);
    expect(stats.percentile).toBeLessThan(100);
  });

  it("reaches back a full year when asked", () => {
    const stats = summarizeSeries(rows, "USD", 365);
    expect(stats.points.length).toBe(5);
    expect(stats.high).toBeCloseTo(7.847, 8);
    expect(stats.low).toBeCloseTo(7.8, 8);
    expect(stats.average).toBeCloseTo((7.8455 + 7.846 + 7.847 + 7.81 + 7.8) / 5, 8);
  });

  it("returns empty stats for a currency with no quotes", () => {
    const stats = summarizeSeries(rows, "ZAR", 90);
    expect(stats.points).toEqual([]);
    expect(stats.current).toBeNull();
    expect(stats.changePct).toBeNull();
    expect(stats.percentile).toBeNull();
  });
});

describe("describeValues", () => {
  it("ignores non-finite values", () => {
    expect(describeValues([1, Number.NaN, 3])).toEqual({ high: 3, low: 1, average: 2 });
    expect(describeValues([])).toEqual({ high: null, low: null, average: null });
  });
});

describe("compareChannels", () => {
  const base = { midRate: 0.05, spreadPct: 0.6, fccPct: 1.95, cashbackPct: 0 };

  it("charges the spread on the exchange and FCC on the card", () => {
    const result = compareChannels({ ...base, mode: "foreign", foreignAmount: 50000 });
    expect(result.bank.hkdCost).toBeCloseTo(2515, 6);
    expect(result.card.hkdCost).toBeCloseTo(2548.75, 6);
    expect(result.winner).toBe("bank");
    expect(result.savingHkd).toBeCloseTo(33.75, 6);
    expect(result.savingPct).toBeCloseTo((33.75 / 2548.75) * 100, 6);
    expect(result.bank.effectiveRate).toBeCloseTo(0.0503, 8);
    expect(result.card.effectiveRate).toBeCloseTo(0.050975, 8);
  });

  it("lets a 0% FCC card with cashback beat the money changer", () => {
    const result = compareChannels({ ...base, fccPct: 0, cashbackPct: 2, mode: "foreign", foreignAmount: 50000 });
    expect(result.card.effectiveRate).toBeCloseTo(0.049, 8);
    expect(result.card.hkdCost).toBeCloseTo(2450, 6);
    expect(result.winner).toBe("card");
  });

  it("compares foreign currency delivered from an HKD budget", () => {
    const result = compareChannels({ ...base, mode: "hkd", hkdBudget: 5000 });
    expect(result.foreignAmount).toBeCloseTo(100000, 6);
    expect(result.bank.foreignAmount).toBeCloseTo(5000 / 0.0503, 4);
    expect(result.card.foreignAmount).toBeCloseTo(5000 / 0.050975, 4);
    expect(result.winner).toBe("bank");
    expect(result.extraForeign).toBeCloseTo(5000 / 0.0503 - 5000 / 0.050975, 4);
    expect(result.savingHkd).toBeCloseTo((5000 / 0.0503 - 5000 / 0.050975) * 0.05, 4);
  });

  it("handles zero amounts and missing rates without NaN", () => {
    const zero = compareChannels({ ...base, mode: "foreign", foreignAmount: 0 });
    expect(zero.bank.hkdCost).toBe(0);
    expect(zero.savingHkd).toBe(0);
    expect(zero.winner).toBe("tie");

    const noRate = compareChannels({ ...base, midRate: Number.NaN, mode: "hkd", hkdBudget: 1000 });
    expect(Number.isFinite(noRate.bank.foreignAmount)).toBe(true);
    expect(Number.isFinite(noRate.card.hkdCost)).toBe(true);
  });

  it("treats negative fee inputs as zero", () => {
    const result = compareChannels({ ...base, spreadPct: -5, fccPct: -1, mode: "foreign", foreignAmount: 1000 });
    expect(result.bank.effectiveRate).toBeCloseTo(0.05, 10);
    expect(result.card.effectiveRate).toBeCloseTo(0.05, 10);
  });
});
