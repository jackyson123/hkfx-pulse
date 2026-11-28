import fallbackJson from "@/data/fallback-rates.json";
import { CURRENCY_CODES, type CurrencyCode } from "./currencies";
import { isFinitePositive } from "./fx";
import type { DailyRow, RatesMode, RatesPayload } from "./types";

export const HKMA_ENDPOINT =
  "https://api.hkma.gov.hk/public/market-data-and-statistics/monthly-statistical-bulletin/er-ir/er-eeri-daily";

const PAGE_SIZE = 420;
const CACHE_TTL_MS = 10 * 60 * 1000;
const FETCH_TIMEOUT_MS = 8000;

interface HkmaRecord {
  end_of_day: string;
  [key: string]: string | number | null;
}

interface CacheEntry {
  payload: RatesPayload;
  fetchedAtMs: number;
}

let cache: CacheEntry | null = null;

const fallbackRows: DailyRow[] = (fallbackJson.rows as Array<Record<string, string | number>>).map((row) => {
  const rates: Partial<Record<CurrencyCode, number>> = {};
  for (const code of CURRENCY_CODES) {
    const value = row[code.toLowerCase()];
    if (typeof value === "number" && Number.isFinite(value)) rates[code] = value;
  }
  const neeri = row.neeri;
  return {
    date: String(row.d),
    rates,
    neeri: typeof neeri === "number" && Number.isFinite(neeri) ? neeri : null,
  };
});

function normalizeRecords(records: HkmaRecord[]): DailyRow[] {
  const rows: DailyRow[] = [];
  for (const record of records) {
    if (!record || typeof record.end_of_day !== "string") continue;
    const rates: Partial<Record<CurrencyCode, number>> = {};
    for (const code of CURRENCY_CODES) {
      const value = record[code.toLowerCase()];
      if (typeof value === "number" && isFinitePositive(value)) rates[code] = value;
    }
    const neeriRaw = record["neeri_2020_trade_wgt"];
    const neeri = typeof neeriRaw === "number" && Number.isFinite(neeriRaw) ? neeriRaw : null;
    rows.push({ date: record.end_of_day, rates, neeri });
  }
  rows.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return rows;
}

function latestOf(rows: DailyRow[], code: CurrencyCode): number | null {
  for (const row of rows) {
    const value = row.rates[code];
    if (isFinitePositive(value)) return value;
  }
  return null;
}

function neeriPair(rows: DailyRow[]): { neeri: number | null; neeriPrev: number | null } {
  const values: number[] = [];
  for (const row of rows) {
    if (row.neeri !== null && isFinitePositive(row.neeri)) values.push(row.neeri);
    if (values.length === 2) break;
  }
  return { neeri: values[0] ?? null, neeriPrev: values[1] ?? null };
}

function buildPayload(rows: DailyRow[], mode: RatesMode, fetchedAt: string, note?: string): RatesPayload {
  const latest: Partial<Record<CurrencyCode, number>> = {};
  for (const code of CURRENCY_CODES) {
    const value = latestOf(rows, code);
    if (value !== null) latest[code] = value;
  }
  const { neeri, neeriPrev } = neeriPair(rows);
  return {
    mode,
    observationDate: rows[0]?.date ?? "",
    fetchedAt,
    rows,
    latest,
    neeri,
    neeriPrev,
    stale: mode === "fallback",
    ...(note ? { note } : {}),
  };
}

function fallbackPayload(note?: string): RatesPayload {
  const generatedAt = (fallbackJson as { generatedAt?: string }).generatedAt ?? fallbackRows[0]?.date ?? "";
  return buildPayload(fallbackRows, "fallback", `${generatedAt}T00:00:00.000Z`, note);
}

async function fetchFromHkma(): Promise<DailyRow[]> {
  const url = `${HKMA_ENDPOINT}?pagesize=${PAGE_SIZE}`;
  const response = await fetch(url, {
    cache: "no-store",
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`HKMA responded ${response.status}`);
  }
  const body = (await response.json()) as {
    header?: { success?: boolean; err_msg?: string };
    result?: { records?: HkmaRecord[] };
  };
  if (!body.header?.success || !Array.isArray(body.result?.records)) {
    throw new Error(body.header?.err_msg || "HKMA returned an unexpected payload");
  }
  const rows = normalizeRecords(body.result.records);
  if (rows.length === 0) throw new Error("HKMA returned no rows");
  return rows;
}

/**
 * HKMA daily HKD exchange rates + NEERI.
 * Short in-memory cache (10 min), `refresh` bypasses it, bundled snapshot if HKMA is unreachable.
 */
export async function getRates(options: { refresh?: boolean } = {}): Promise<RatesPayload> {
  const now = Date.now();
  if (!options.refresh && cache && now - cache.fetchedAtMs < CACHE_TTL_MS) {
    return { ...cache.payload, mode: "cache" };
  }

  try {
    const rows = await fetchFromHkma();
    const fetchedAt = new Date(now).toISOString();
    const payload = buildPayload(rows, "live", fetchedAt);
    cache = { payload, fetchedAtMs: now };
    return payload;
  } catch (error) {
    const reason = error instanceof Error ? error.message : "unknown error";
    if (cache) {
      return {
        ...cache.payload,
        mode: "cache",
        note: `HKMA refresh failed (${reason}); showing the last successful fetch.`,
      };
    }
    return fallbackPayload(`HKMA unreachable (${reason}); showing the bundled snapshot.`);
  }
}

/** Test hook — forget any in-memory cache. */
export function clearRatesCache(): void {
  cache = null;
}

export function fallbackObservationDate(): string {
  return fallbackRows[0]?.date ?? "";
}
