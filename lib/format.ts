import type { CurrencyMeta } from "./currencies";
import type { Lang } from "./i18n";

const numberFormatters = new Map<string, Intl.NumberFormat>();

function nf(decimals: number, grouping = true): Intl.NumberFormat {
  const key = `${decimals}:${grouping}`;
  let formatter = numberFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat("en-HK", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
      useGrouping: grouping,
    });
    numberFormatters.set(key, formatter);
  }
  return formatter;
}

export function fmtNumber(value: number | null | undefined, decimals = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return nf(decimals).format(value);
}

export function fmtHkd(value: number | null | undefined, decimals = 2): string {
  return `HK$${fmtNumber(value, decimals)}`;
}

export function fmtForeign(value: number | null | undefined, code: string, decimals = 0): string {
  return `${fmtNumber(value, decimals)} ${code}`;
}

/** Headline quote in HK convention: HK$4.97 per 100 JPY, HK$7.8455 per 1 USD. */
export function rateHeadline(ratePerUnit: number | null | undefined, meta: CurrencyMeta): string {
  if (ratePerUnit === null || ratePerUnit === undefined || !Number.isFinite(ratePerUnit)) return "—";
  const scaled = ratePerUnit * meta.unit;
  return `HK$${fmtNumber(scaled, meta.unitDecimals)}`;
}

export function ratePerUnitText(ratePerUnit: number | null | undefined, meta: CurrencyMeta): string {
  if (ratePerUnit === null || ratePerUnit === undefined || !Number.isFinite(ratePerUnit)) return "—";
  return `HK$${fmtNumber(ratePerUnit, meta.perUnitDecimals)} / ${meta.code}`;
}

export function unitLabel(meta: CurrencyMeta, lang: Lang): string {
  if (meta.unit === 1) return lang === "zh" ? `每 1 ${meta.code}` : `per 1 ${meta.code}`;
  const units = fmtNumber(meta.unit, 0);
  return lang === "zh" ? `每 ${units} ${meta.code}` : `per ${units} ${meta.code}`;
}

export function fmtPct(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return `${fmtNumber(value, digits)}%`;
}

export function fmtSignedPct(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  const rounded = Number(value.toFixed(digits));
  if (rounded === 0) return `${fmtNumber(0, digits)}%`;
  const sign = rounded > 0 ? "+" : "";
  return `${sign}${fmtNumber(rounded, digits)}%`;
}

export function fmtDate(iso: string, lang: Lang): string {
  if (!iso) return "—";
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(lang === "zh" ? "zh-HK" : "en-GB", {
    timeZone: "UTC",
    year: "numeric",
    month: lang === "zh" ? "long" : "short",
    day: "numeric",
  }).format(date);
}

export function fmtDateTime(iso: string, lang: Lang): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(lang === "zh" ? "zh-HK" : "en-GB", {
    timeZone: "Asia/Hong_Kong",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

/** Percentile → 0..100 integer for the bar. */
export function percentileWidth(percentile: number | null): number {
  if (percentile === null || !Number.isFinite(percentile)) return 0;
  return Math.min(100, Math.max(0, percentile));
}
