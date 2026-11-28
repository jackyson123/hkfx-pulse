import type { CurrencyCode } from "./currencies";
import type { DailyRow } from "./types";

export const DAY_MS = 86_400_000;

export function isFinitePositive(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

/** HKD needed to buy `foreignAmount` units at a mid rate quoted as HKD per unit. */
export function toHkd(foreignAmount: number, ratePerUnit: number): number {
  if (!Number.isFinite(foreignAmount) || !isFinitePositive(ratePerUnit)) return NaN;
  return foreignAmount * ratePerUnit;
}

/** Foreign units obtainable with `hkd` at a mid rate quoted as HKD per unit. */
export function fromHkd(hkd: number, ratePerUnit: number): number {
  if (!Number.isFinite(hkd) || !isFinitePositive(ratePerUnit)) return NaN;
  return hkd / ratePerUnit;
}

/** HKMA quotes HKD per 1 unit; multiply up for the “per 100 / 1,000 / 10,000” convention. */
export function scaledRate(ratePerUnit: number, unit: number): number {
  if (!Number.isFinite(ratePerUnit) || !Number.isFinite(unit)) return NaN;
  return ratePerUnit * unit;
}

export function changePercent(current: number, past: number): number | null {
  if (!Number.isFinite(current) || !isFinitePositive(past)) return null;
  return ((current - past) / past) * 100;
}

function shiftIsoDate(iso: string, days: number): string {
  const ms = Date.parse(`${iso}T00:00:00Z`);
  if (Number.isNaN(ms)) return iso;
  return new Date(ms + days * DAY_MS).toISOString().slice(0, 10);
}

/** Newest-first rows: first value at or before the target date (market days only). */
export function valueAtOrBefore(rows: DailyRow[], code: CurrencyCode, targetIso: string): number | null {
  for (const row of rows) {
    if (row.date <= targetIso) {
      const value = row.rates[code];
      if (isFinitePositive(value)) return value;
    }
  }
  return null;
}

export interface SeriesPoint {
  date: string;
  value: number;
}

export interface PeriodStats {
  points: SeriesPoint[];
  high: number | null;
  low: number | null;
  average: number | null;
  current: number | null;
  changePct: number | null;
  percentile: number | null;
  days: number;
}

/**
 * Build an oldest-first series of `days` calendar days for one currency,
 * plus period statistics and the current value's percentile inside the period.
 */
export function summarizeSeries(rows: DailyRow[], code: CurrencyCode, days: number): PeriodStats {
  const current = latestValue(rows, code);
  const points: SeriesPoint[] = [];
  for (let i = rows.length - 1; i >= 0; i -= 1) {
    const value = rows[i].rates[code];
    if (isFinitePositive(value)) points.push({ date: rows[i].date, value });
  }
  const cutoff = current && rows[0] ? shiftIsoDate(rows[0].date, -days) : null;
  const windowed = cutoff ? points.filter((point) => point.date >= cutoff) : points;
  const stats = describeValues(windowed.map((point) => point.value));
  const first = windowed.length > 0 ? windowed[0].value : null;
  return {
    points: windowed,
    high: stats.high,
    low: stats.low,
    average: stats.average,
    current,
    changePct: current !== null && first !== null ? changePercent(current, first) : null,
    percentile: current !== null ? percentileRank(windowed.map((point) => point.value), current) : null,
    days,
  };
}

export function describeValues(values: number[]): { high: number | null; low: number | null; average: number | null } {
  const clean = values.filter((value) => Number.isFinite(value));
  if (clean.length === 0) return { high: null, low: null, average: null };
  let high = clean[0];
  let low = clean[0];
  let sum = 0;
  for (const value of clean) {
    if (value > high) high = value;
    if (value < low) low = value;
    sum += value;
  }
  return { high, low, average: sum / clean.length };
}

export function latestValue(rows: DailyRow[], code: CurrencyCode): number | null {
  for (const row of rows) {
    const value = row.rates[code];
    if (isFinitePositive(value)) return value;
  }
  return null;
}

/**
 * Percentile rank of `value` inside `series`, 0 (cheapest) to 100 (dearest).
 * Higher HKD-per-unit means the foreign currency is more expensive in HKD.
 */
export function percentileRank(series: number[], value: number): number | null {
  const clean = series.filter((item) => Number.isFinite(item));
  if (clean.length === 0 || !Number.isFinite(value)) return null;
  if (clean.length === 1) return 50;
  const below = clean.filter((item) => item < value).length;
  const equal = clean.filter((item) => item === value).length;
  return ((below + equal / 2) / clean.length) * 100;
}

export type PercentileBand = "low" | "mid" | "high";

export function percentileBand(percentile: number | null): PercentileBand {
  if (percentile === null || !Number.isFinite(percentile)) return "mid";
  if (percentile <= 30) return "low";
  if (percentile >= 70) return "high";
  return "mid";
}

export interface FeeInputs {
  /** Mid-market HKD per 1 foreign unit (HKMA). */
  midRate: number;
  /** Bank TT / cash exchange spread over mid, in percent (e.g. 0.6 = 0.6%). */
  spreadPct: number;
  /** Credit-card foreign currency conversion charge, in percent (1.95 typical, 0 allowed). */
  fccPct: number;
  /** Card cashback on overseas spend, in percent. */
  cashbackPct: number;
}

export interface ChannelResult {
  /** HKD that leaves the account for the requested amount. */
  hkdCost: number;
  /** Foreign currency received (equals the request in "foreign" mode). */
  foreignAmount: number;
  /** All-in HKD paid per 1 unit of foreign currency. */
  effectiveRate: number;
  /** All-in fee over mid-market, in percent. */
  feePct: number;
}

export type CalcMode = "foreign" | "hkd";

export interface ComparisonInput extends FeeInputs {
  mode: CalcMode;
  /** Set in "foreign" mode: how much foreign currency is needed. */
  foreignAmount?: number;
  /** Set in "hkd" mode: how many HKD are available. */
  hkdBudget?: number;
}

export interface Comparison {
  mode: CalcMode;
  foreignAmount: number;
  hkdCost: number;
  bank: ChannelResult;
  card: ChannelResult;
  winner: "bank" | "card" | "tie";
  /** HKD saved by the better channel (always >= 0). */
  savingHkd: number;
  /** Saving as a share of the worse channel's cost. */
  savingPct: number;
  /** In "hkd" mode, extra foreign units the better channel delivers. */
  extraForeign?: number;
}

export function compareChannels(input: ComparisonInput): Comparison {
  const { mode, midRate, spreadPct, fccPct, cashbackPct } = input;
  const safeMid = isFinitePositive(midRate) ? midRate : 0;
  const spread = Math.max(0, Number.isFinite(spreadPct) ? spreadPct : 0) / 100;
  const fcc = Math.max(0, Number.isFinite(fccPct) ? fccPct : 0) / 100;
  const cashback = Math.min(1, Math.max(0, Number.isFinite(cashbackPct) ? cashbackPct : 0) / 100);

  if (!isFinitePositive(safeMid)) {
    const empty: ChannelResult = { hkdCost: 0, foreignAmount: 0, effectiveRate: 0, feePct: 0 };
    return {
      mode,
      foreignAmount: 0,
      hkdCost: 0,
      bank: { ...empty },
      card: { ...empty },
      winner: "tie",
      savingHkd: 0,
      savingPct: 0,
      ...(mode === "hkd" ? { extraForeign: 0 } : {}),
    };
  }

  const bankFactor = safeMid * (1 + spread);
  const cardFactor = safeMid * (1 + fcc) * (1 - cashback);

  const requestedForeign = Math.max(0, Number.isFinite(input.foreignAmount) ? (input.foreignAmount as number) : 0);
  const requestedHkd = Math.max(0, Number.isFinite(input.hkdBudget) ? (input.hkdBudget as number) : 0);

  let bank: ChannelResult;
  let card: ChannelResult;
  let foreignAmount: number;
  let hkdCost: number;

  if (mode === "hkd") {
    foreignAmount = requestedHkd / safeMid;
    hkdCost = requestedHkd;
    const bankForeign = requestedHkd / bankFactor;
    const cardForeign = cardFactor > 0 ? requestedHkd / cardFactor : Number.POSITIVE_INFINITY;
    bank = {
      hkdCost: requestedHkd,
      foreignAmount: bankForeign,
      effectiveRate: bankFactor,
      feePct: spread * 100,
    };
    card = {
      hkdCost: requestedHkd,
      foreignAmount: cardForeign,
      effectiveRate: cardFactor,
      feePct: (cardFactor / (safeMid || 1) - 1) * 100,
    };
    const extraForeign = Number.isFinite(cardForeign) ? cardForeign - bankForeign : 0;
    return {
      mode,
      foreignAmount,
      hkdCost,
      bank,
      card,
      winner: extraForeign > 1e-9 ? "card" : extraForeign < -1e-9 ? "bank" : "tie",
      savingHkd: Math.abs(extraForeign) * safeMid,
      savingPct: requestedHkd > 0 ? (Math.abs(extraForeign) * safeMid * 100) / requestedHkd : 0,
      extraForeign: Math.abs(extraForeign),
    };
  }

  foreignAmount = requestedForeign;
  const bankCost = requestedForeign * bankFactor;
  const cardCost = requestedForeign * cardFactor;
  hkdCost = Math.min(bankCost, cardCost);
  bank = {
    hkdCost: bankCost,
    foreignAmount: requestedForeign,
    effectiveRate: bankFactor,
    feePct: spread * 100,
  };
  card = {
    hkdCost: cardCost,
    foreignAmount: requestedForeign,
    effectiveRate: cardFactor,
    feePct: (cardFactor / (safeMid || 1) - 1) * 100,
  };
  const diff = bankCost - cardCost;
  const worst = Math.max(bankCost, cardCost);
  return {
    mode,
    foreignAmount,
    hkdCost,
    bank,
    card,
    winner: diff > 1e-9 ? "card" : diff < -1e-9 ? "bank" : "tie",
    savingHkd: Math.abs(diff),
    savingPct: worst > 0 ? (Math.abs(diff) / worst) * 100 : 0,
  };
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}
