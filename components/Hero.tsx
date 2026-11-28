"use client";

import { CURRENCIES, TRAVEL_CODES, type CurrencyCode } from "@/lib/currencies";
import { fmtDate, fmtDateTime, fmtSignedPct, rateHeadline, unitLabel } from "@/lib/format";
import { t, type Lang } from "@/lib/i18n";
import type { CurrencySnapshot } from "@/lib/stats";
import type { RatesPayload } from "@/lib/types";
import { CurrencyBadge } from "./ui";

function Tile({
  label,
  children,
  accent,
}: {
  label: string;
  children: React.ReactNode;
  accent: string;
}) {
  return (
    <div className="card relative overflow-hidden p-3.5">
      <span className={`absolute inset-x-0 top-0 h-0.5 ${accent}`} aria-hidden />
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

export default function Hero({
  lang,
  payload,
  snapshots,
}: {
  lang: Lang;
  payload: RatesPayload;
  snapshots: Record<string, CurrencySnapshot>;
}) {
  const travel = TRAVEL_CODES.map((code) => snapshots[code]).filter(
    (item): item is CurrencySnapshot => Boolean(item) && item.percentile90 !== null,
  );
  const sorted = [...travel].sort((a, b) => (a.percentile90 ?? 50) - (b.percentile90 ?? 50));
  const cheapest = sorted[0];
  const priciest = sorted[sorted.length - 1];
  const neeriChange =
    payload.neeri !== null && payload.neeriPrev !== null && payload.neeriPrev !== 0
      ? ((payload.neeri - payload.neeriPrev) / payload.neeriPrev) * 100
      : null;

  const quote = (code: CurrencyCode) => {
    const meta = CURRENCIES[code];
    return `${rateHeadline(snapshots[code]?.rate, meta)} ${unitLabel(meta, lang)}`;
  };

  return (
    <div className="animate-fade-up">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className="chip border-emerald-200 bg-emerald-50 text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden />
            {t(lang, "dataSource")}
          </span>
          <span className="text-[11px] text-slate-400">
            {t(lang, "lastUpdated")} {fmtDateTime(payload.fetchedAt, lang)}
          </span>
        </div>
        <h2 className="text-2xl font-bold leading-tight tracking-tight text-slate-900 sm:text-[30px]">
          {t(lang, "heroTitle")}
        </h2>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-500">{t(lang, "heroLead")}</p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Tile label={t(lang, "cheapest90")} accent="bg-gradient-to-r from-emerald-400 to-teal-500">
          {cheapest ? (
            <>
              <div className="flex items-baseline gap-1.5">
                <CurrencyBadge code={cheapest.code} size="sm" />
                <span className="text-lg font-bold tracking-tight text-slate-900">{cheapest.code}</span>
                <span className="tnum text-[11px] font-semibold text-emerald-600">
                  P{Math.round(cheapest.percentile90 ?? 0)}
                </span>
              </div>
              <p className="tnum mt-0.5 text-[11px] text-slate-500">{quote(cheapest.code)}</p>
            </>
          ) : (
            <p className="text-sm text-slate-400">—</p>
          )}
        </Tile>

        <Tile label={t(lang, "priciest90")} accent="bg-gradient-to-r from-rose-300 to-rose-500">
          {priciest ? (
            <>
              <div className="flex items-baseline gap-1.5">
                <CurrencyBadge code={priciest.code} size="sm" />
                <span className="text-lg font-bold tracking-tight text-slate-900">{priciest.code}</span>
                <span className="tnum text-[11px] font-semibold text-rose-500">
                  P{Math.round(priciest.percentile90 ?? 0)}
                </span>
              </div>
              <p className="tnum mt-0.5 text-[11px] text-slate-500">{quote(priciest.code)}</p>
            </>
          ) : (
            <p className="text-sm text-slate-400">—</p>
          )}
        </Tile>

        <Tile label={t(lang, "hkdStrength")} accent="bg-gradient-to-r from-indigo-400 to-violet-500">
          <div className="flex items-baseline gap-2">
            <span className="tnum text-lg font-bold tracking-tight text-slate-900">
              {payload.neeri === null ? "—" : payload.neeri.toFixed(2)}
            </span>
            <span
              className={`tnum text-[11px] font-semibold ${
                neeriChange === null ? "text-slate-400" : neeriChange < 0 ? "text-emerald-600" : "text-rose-500"
              }`}
            >
              {fmtSignedPct(neeriChange, 1)}
            </span>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-slate-500" title={t(lang, "neeriFull")}>
            {t(lang, "neeri")} · 2020
          </p>
        </Tile>

        <Tile label={t(lang, "observationDay")} accent="bg-gradient-to-r from-slate-300 to-slate-400">
          <p className="tnum text-lg font-bold tracking-tight text-slate-900">
            {fmtDate(payload.observationDate, lang)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {payload.mode === "fallback"
              ? t(lang, "modeFallbackHint")
              : payload.mode === "cache"
                ? t(lang, "modeCacheHint")
                : t(lang, "modeLiveHint")}
          </p>
        </Tile>
      </div>
    </div>
  );
}
