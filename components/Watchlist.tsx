"use client";

import { useEffect, useMemo, useState } from "react";
import { CURRENCIES, CURRENCY_CODES, type CurrencyCode } from "@/lib/currencies";
import { fmtNumber, fmtSignedPct, rateHeadline, unitLabel } from "@/lib/format";
import { t, type Lang } from "@/lib/i18n";
import type { CurrencySnapshot } from "@/lib/stats";
import {
  WATCHLIST_KEY,
  addWatchItem,
  parseWatchlist,
  removeWatchItem,
  serializeWatchlist,
  watchStatus,
  type WatchItem,
} from "@/lib/watchlist";
import { CurrencyBadge, SectionCard, SectionHeading } from "./ui";

export default function Watchlist({
  lang,
  snapshots,
  defaultCode,
}: {
  lang: Lang;
  snapshots: Record<string, CurrencySnapshot>;
  defaultCode: CurrencyCode;
}) {
  const [items, setItems] = useState<WatchItem[]>([]);
  const [code, setCode] = useState<CurrencyCode>(defaultCode);
  const [target, setTarget] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setItems(parseWatchlist(window.localStorage.getItem(WATCHLIST_KEY)));
    } catch {
      setItems([]);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    setCode(defaultCode);
  }, [defaultCode]);

  const persist = (next: WatchItem[]) => {
    setItems(next);
    try {
      window.localStorage.setItem(WATCHLIST_KEY, serializeWatchlist(next));
    } catch {
      /* storage full or blocked — the list still works for this session */
    }
  };

  const meta = CURRENCIES[code];
  const current = snapshots[code]?.rate ?? null;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = Number(target.replace(/,/g, ""));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError(lang === "zh" ? "請輸入有效目標價" : "Enter a valid target");
      return;
    }
    setError(null);
    const item: WatchItem = {
      id:
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${code}-${Date.now()}`,
      code,
      target: parsed,
      note: note.trim().slice(0, 140),
      createdAt: new Date().toISOString(),
    };
    persist(addWatchItem(items, item));
    setTarget("");
    setNote("");
  };

  const rows = useMemo(
    () =>
      items.map((item) => {
        const itemMeta = CURRENCIES[item.code];
        const rate = snapshots[item.code]?.rate ?? null;
        const currentHeadline = rate === null ? null : rate * itemMeta.unit;
        return { item, itemMeta, currentHeadline, status: watchStatus(currentHeadline, item.target) };
      }),
    [items, snapshots],
  );

  return (
    <SectionCard className="p-4 sm:p-5">
      <SectionHeading
        title={t(lang, "watchTitle")}
        lead={t(lang, "watchLead")}
        right={<span className="text-[10px] text-slate-400">{t(lang, "watchSaved")}</span>}
      />

      <form onSubmit={submit} className="mt-3 space-y-2">
        <div className="grid gap-2 sm:grid-cols-[6.5rem_minmax(0,1fr)]">
          <div>
            <label className="label" htmlFor="watch-currency">
              {t(lang, "watchCurrency")}
            </label>
            <select
              id="watch-currency"
              value={code}
              onChange={(event) => setCode(event.target.value as CurrencyCode)}
              className="field mt-1 py-1.5 text-sm font-semibold"
            >
              {CURRENCY_CODES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="watch-target">
              {t(lang, "watchTarget")} · {unitLabel(meta, lang)}
            </label>
            <div className="mt-1 flex gap-2">
              <input
                id="watch-target"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={target}
                onChange={(event) => setTarget(event.target.value)}
                placeholder={current === null ? "" : fmtNumber(current * meta.unit, meta.unitDecimals)}
                className="field tnum flex-1 py-1.5 text-sm"
              />
              <button type="submit" className="btn-primary shrink-0 px-3 py-1.5 text-xs">
                {t(lang, "watchAdd")}
              </button>
            </div>
          </div>
        </div>
        <div>
          <label className="sr-only" htmlFor="watch-note">
            {t(lang, "watchNote")}
          </label>
          <input
            id="watch-note"
            type="text"
            maxLength={140}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder={t(lang, "watchNote")}
            className="field py-1.5 text-sm"
          />
        </div>
        {error ? (
          <p role="alert" className="text-[11px] font-medium text-rose-600">
            {error}
          </p>
        ) : (
          <p className="text-[11px] text-slate-400">{t(lang, "watchUnitHint")}</p>
        )}
      </form>

      <div className="mt-3 space-y-1.5">
        {ready && rows.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-3 py-4 text-center text-[12px] leading-relaxed text-slate-400">
            {t(lang, "watchEmpty")}
          </p>
        ) : null}

        {rows.map(({ item, itemMeta, currentHeadline, status }) => (
          <div
            key={item.id}
            className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-slate-200 bg-white px-3 py-2"
          >
            <CurrencyBadge code={item.code} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-sm font-bold text-slate-900">{item.code}</span>
                <span className="tnum text-[11px] text-slate-500">
                  {t(lang, "watchTarget")} HK${fmtNumber(item.target, itemMeta.unitDecimals)}
                  <span className="text-slate-400"> · {unitLabel(itemMeta, lang)}</span>
                </span>
              </div>
              <p className="tnum text-[11px] text-slate-500">
                {t(lang, "current")} {currentHeadline === null ? "—" : rateHeadline(currentHeadline / itemMeta.unit, itemMeta)}
                {status.gapPct !== null ? (
                  <span className={`ml-1.5 font-semibold ${status.hit ? "text-emerald-600" : "text-amber-600"}`}>
                    {t(lang, "watchAway")} {fmtSignedPct(status.gapPct)}
                  </span>
                ) : null}
              </p>
              {item.note ? <p className="truncate text-[11px] text-slate-400">{item.note}</p> : null}
            </div>
            <span
              className={`chip shrink-0 text-[10px] font-bold ${
                status.hit
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-amber-200 bg-amber-50 text-amber-700"
              }`}
            >
              {status.hit ? t(lang, "watchHit") : t(lang, "watchAbove")}
            </span>
            <button
              type="button"
              onClick={() => persist(removeWatchItem(items, item.id))}
              aria-label={`${t(lang, "watchDelete")} ${item.code}`}
              className="rounded-lg p-1 text-slate-300 transition hover:bg-rose-50 hover:text-rose-500"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </SectionCard>
  );
}
