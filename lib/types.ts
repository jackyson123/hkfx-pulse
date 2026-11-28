import type { CurrencyCode } from "./currencies";

/** One HKMA observation day. Values are HKD per 1 unit of the foreign currency. */
export interface DailyRow {
  /** ISO date of the HKMA end-of-day observation. */
  date: string;
  rates: Partial<Record<CurrencyCode, number>>;
  neeri: number | null;
}

export type RatesMode = "live" | "cache" | "fallback";

export interface RatesPayload {
  /** Where this data came from: HKMA live, in-memory cache, or bundled snapshot. */
  mode: RatesMode;
  /** HKMA observation date of the newest row (end_of_day). */
  observationDate: string;
  /** ISO timestamp of when the numbers were fetched from HKMA (or the snapshot was generated). */
  fetchedAt: string;
  /** Newest-first daily rows, up to ~420 trading days. */
  rows: DailyRow[];
  /** Newest value per currency. */
  latest: Partial<Record<CurrencyCode, number>>;
  /** Newest NEERI (2020 trade-weighted) value. */
  neeri: number | null;
  /** Previous NEERI value, for a day-on-day change. */
  neeriPrev: number | null;
  /** True when HKMA timed out and the bundled snapshot is being served. */
  stale: boolean;
  /** Optional note about why the fallback was used. */
  note?: string;
}
