import { isCurrencyCode, type CurrencyCode } from "./currencies";
import { changePercent, isFinitePositive } from "./fx";

export interface WatchItem {
  id: string;
  code: CurrencyCode;
  /** Target quoted in Hong Kong convention (HKD per display unit, e.g. per 100 JPY). */
  target: number;
  note: string;
  createdAt: string;
}

export const WATCHLIST_KEY = "hkfx-pulse:watchlist:v1";
export const LANG_KEY = "hkfx-pulse:lang:v1";

export function parseWatchlist(raw: string | null): WatchItem[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const items: WatchItem[] = [];
    for (const entry of data) {
      if (!entry || typeof entry !== "object") continue;
      const record = entry as Record<string, unknown>;
      const code = typeof record.code === "string" ? record.code.toUpperCase() : "";
      const target = typeof record.target === "number" ? record.target : Number(record.target);
      if (!isCurrencyCode(code) || !isFinitePositive(target)) continue;
      items.push({
        id: typeof record.id === "string" && record.id ? record.id : `${code}-${target}-${items.length}`,
        code,
        target,
        note: typeof record.note === "string" ? record.note.slice(0, 140) : "",
        createdAt: typeof record.createdAt === "string" ? record.createdAt : "",
      });
    }
    return items;
  } catch {
    return [];
  }
}

export function serializeWatchlist(items: WatchItem[]): string {
  return JSON.stringify(items);
}

export function addWatchItem(items: WatchItem[], item: WatchItem): WatchItem[] {
  return [item, ...items.filter((existing) => existing.id !== item.id)];
}

export function removeWatchItem(items: WatchItem[], id: string): WatchItem[] {
  return items.filter((item) => item.id !== id);
}

export interface WatchStatus {
  /** True when today's quote is at or below the target (cheap enough to buy). */
  hit: boolean;
  /** How far today's quote sits from the target, in percent of the target. */
  gapPct: number | null;
}

export function watchStatus(current: number | null | undefined, target: number | null | undefined): WatchStatus {
  if (!isFinitePositive(current) || !isFinitePositive(target)) return { hit: false, gapPct: null };
  return { hit: current <= target, gapPct: changePercent(current, target) };
}
