import type { CurrencyCode } from "./currencies";
import { percentileBand, summarizeSeries, type PercentileBand } from "./fx";
import type { DailyRow } from "./types";

export interface CurrencySnapshot {
  code: CurrencyCode;
  rate: number | null;
  change30: number | null;
  change90: number | null;
  percentile90: number | null;
  band: PercentileBand;
  high90: number | null;
  low90: number | null;
  average90: number | null;
}

export function snapshotFor(rows: DailyRow[], code: CurrencyCode): CurrencySnapshot {
  const series90 = summarizeSeries(rows, code, 90);
  const series30 = summarizeSeries(rows, code, 30);
  return {
    code,
    rate: series90.current,
    change30: series30.changePct,
    change90: series90.changePct,
    percentile90: series90.percentile,
    band: percentileBand(series90.percentile),
    high90: series90.high,
    low90: series90.low,
    average90: series90.average,
  };
}

export function snapshotAll(rows: DailyRow[], codes: readonly CurrencyCode[]): Record<string, CurrencySnapshot> {
  const result: Record<string, CurrencySnapshot> = {};
  for (const code of codes) result[code] = snapshotFor(rows, code);
  return result;
}
