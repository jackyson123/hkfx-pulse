"use client";

import { useMemo, useState } from "react";
import { CURRENCIES, CURRENCY_CODES, type CurrencyCode } from "@/lib/currencies";
import { compareChannels, type CalcMode } from "@/lib/fx";
import { fmtHkd, fmtNumber, rateHeadline, unitLabel } from "@/lib/format";
import { t, type Lang } from "@/lib/i18n";
import type { CurrencySnapshot } from "@/lib/stats";
import { SectionCard, SectionHeading, Segmented } from "./ui";

function toNumber(value: string): number {
  const parsed = Number(value.replace(/,/g, "").trim());
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

function ChannelCard({
  title,
  hint,
  big,
  sub,
  note,
  winner,
  badge,
  tone,
}: {
  title: string;
  hint: string;
  big: string;
  sub: string;
  note: string;
  winner: boolean;
  badge: string;
  tone: "bank" | "card";
}) {
  const accent = tone === "bank" ? "from-slate-500 to-slate-700" : "from-indigo-500 to-violet-600";
  return (
    <div
      className={`relative overflow-hidden rounded-xl border p-3.5 transition ${
        winner ? "border-emerald-300 bg-emerald-50/40 ring-1 ring-emerald-300" : "border-slate-200 bg-white"
      }`}
    >
      <span className={`absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${accent}`} aria-hidden />
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-slate-700">{title}</p>
          <p className="mt-0.5 truncate text-[11px] text-slate-400">{hint}</p>
        </div>
        {winner ? (
          <span className="chip shrink-0 border-emerald-200 bg-emerald-100/80 text-[10px] font-bold text-emerald-800">
            {badge}
          </span>
        ) : null}
      </div>
      <p className="tnum mt-2 break-words text-xl font-bold tracking-tight text-slate-900">{big}</p>
      <p className="tnum mt-1 text-[11px] text-slate-500">{sub}</p>
      <p className="mt-0.5 text-[11px] text-slate-400">{note}</p>
    </div>
  );
}

export default function Calculator({
  lang,
  snapshots,
}: {
  lang: Lang;
  snapshots: Record<string, CurrencySnapshot>;
}) {
  const [code, setCode] = useState<CurrencyCode>("JPY");
  const [mode, setMode] = useState<CalcMode>("foreign");
  const [foreignInput, setForeignInput] = useState("50000");
  const [hkdInput, setHkdInput] = useState("5000");
  const [spread, setSpread] = useState("0.6");
  const [fcc, setFcc] = useState("1.95");
  const [cashback, setCashback] = useState("0");

  const meta = CURRENCIES[code];
  const midRate = snapshots[code]?.rate ?? 0;

  const result = useMemo(
    () =>
      compareChannels({
        mode,
        midRate,
        foreignAmount: toNumber(foreignInput),
        hkdBudget: toNumber(hkdInput),
        spreadPct: toNumber(spread),
        fccPct: toNumber(fcc),
        cashbackPct: toNumber(cashback),
      }),
    [mode, midRate, foreignInput, hkdInput, spread, fcc, cashback],
  );

  const winnerIsCard = result.winner === "card";
  const winnerIsTie = result.winner === "tie";
  const winnerName = winnerIsCard ? t(lang, "cardChannel") : t(lang, "bankChannel");

  const bigFor = (foreign: number, hkd: number) =>
    mode === "hkd" ? `${fmtNumber(foreign, 0)} ${code}` : fmtHkd(hkd);

  const verdict = winnerIsTie
    ? t(lang, "tie")
    : mode === "hkd"
      ? `${winnerName} · +${fmtNumber(result.extraForeign ?? 0, 0)} ${code}（≈ ${fmtHkd(result.savingHkd)}）`
      : `${winnerName} · ${t(lang, "savesYou")} ${fmtHkd(result.savingHkd)}（${fmtNumber(result.savingPct, 2)}%）`;

  const presets = mode === "foreign" ? [100, 500, 1000].map((x) => x * meta.unit) : [1000, 5000, 10000];

  return (
    <SectionCard className="p-4 sm:p-5">
      <SectionHeading title={t(lang, "calculatorTitle")} lead={t(lang, "calculatorLead")} />

      <div className="mt-3.5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
        <div className="space-y-3">
          <Segmented<CalcMode>
            ariaLabel={t(lang, "calculatorTitle")}
            value={mode}
            onChange={setMode}
            options={[
              { value: "foreign", label: t(lang, "modeForeign") },
              { value: "hkd", label: t(lang, "modeHkd") },
            ]}
          />

          <div>
            <label className="label" htmlFor="calc-amount">
              {mode === "foreign" ? t(lang, "foreignAmount") : t(lang, "hkdAmount")}
            </label>
            <div className="mt-1 flex gap-2">
              <div className="relative flex-1">
                <input
                  id="calc-amount"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={mode === "foreign" ? foreignInput : hkdInput}
                  onChange={(event) =>
                    mode === "foreign" ? setForeignInput(event.target.value) : setHkdInput(event.target.value)
                  }
                  className="field tnum pr-12 text-base font-semibold"
                />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-semibold text-slate-400">
                  {mode === "hkd" ? "HKD" : ""}
                </span>
              </div>
              <label className="sr-only" htmlFor="calc-currency">
                {t(lang, "watchCurrency")}
              </label>
              <select
                id="calc-currency"
                value={code}
                onChange={(event) => {
                  const next = event.target.value as CurrencyCode;
                  setCode(next);
                  setForeignInput(String(500 * CURRENCIES[next].unit));
                }}
                className="field w-auto min-w-[6.5rem] font-semibold"
              >
                {CURRENCY_CODES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {presets.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => (mode === "foreign" ? setForeignInput(String(value)) : setHkdInput(String(value)))}
                  className="chip tnum border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
                >
                  {mode === "foreign" ? `${fmtNumber(value, 0)} ${code}` : fmtHkd(value, 0)}
                </button>
              ))}
              <span className="tnum ml-auto text-[11px] text-slate-400">
                {t(lang, "midRate")} {rateHeadline(midRate, meta)} {unitLabel(meta, lang)}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{t(lang, "settings")}</p>
            <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
              <div>
                <label className="text-[11px] font-medium text-slate-600" htmlFor="calc-spread">
                  {t(lang, "spreadLabel")}
                </label>
                <div className="relative mt-1">
                  <input
                    id="calc-spread"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.05"
                    value={spread}
                    onChange={(event) => setSpread(event.target.value)}
                    className="field tnum py-1.5 pr-7 text-sm"
                  />
                  <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[11px] text-slate-400">
                    %
                  </span>
                </div>
              </div>
              <div>
                <label className="text-[11px] font-medium text-slate-600" htmlFor="calc-fcc">
                  {t(lang, "fccLabel")}
                </label>
                <div className="relative mt-1">
                  <input
                    id="calc-fcc"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.05"
                    value={fcc}
                    onChange={(event) => setFcc(event.target.value)}
                    className="field tnum py-1.5 pr-7 text-sm"
                  />
                  <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[11px] text-slate-400">
                    %
                  </span>
                </div>
                <div className="mt-1 flex gap-1">
                  <button
                    type="button"
                    onClick={() => setFcc("1.95")}
                    className={`chip px-2 py-0.5 text-[10px] ${fcc === "1.95" ? "border-indigo-200 bg-indigo-50 text-indigo-700" : "border-slate-200 bg-white text-slate-500"}`}
                  >
                    {t(lang, "fccStandard")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFcc("0")}
                    className={`chip px-2 py-0.5 text-[10px] ${fcc === "0" ? "border-indigo-200 bg-indigo-50 text-indigo-700" : "border-slate-200 bg-white text-slate-500"}`}
                  >
                    {t(lang, "fccZero")}
                  </button>
                </div>
              </div>
              <div>
                <label className="text-[11px] font-medium text-slate-600" htmlFor="calc-cashback">
                  {t(lang, "cashbackLabel")}
                </label>
                <div className="relative mt-1">
                  <input
                    id="calc-cashback"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.1"
                    value={cashback}
                    onChange={(event) => setCashback(event.target.value)}
                    className="field tnum py-1.5 pr-7 text-sm"
                  />
                  <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[11px] text-slate-400">
                    %
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <ChannelCard
              title={t(lang, "bankChannel")}
              hint={t(lang, "bankHint")}
              big={bigFor(result.bank.foreignAmount, result.bank.hkdCost)}
              sub={`${t(lang, "effectiveRate")} ${rateHeadline(result.bank.effectiveRate, meta)} ${unitLabel(meta, lang)}`}
              note={`${t(lang, "midRate")} +${spread || "0"}%`}
              winner={!winnerIsCard && !winnerIsTie}
              badge={t(lang, "betterChoice")}
              tone="bank"
            />
            <ChannelCard
              title={t(lang, "cardChannel")}
              hint={t(lang, "cardHint")}
              big={bigFor(result.card.foreignAmount, result.card.hkdCost)}
              sub={`${t(lang, "effectiveRate")} ${rateHeadline(result.card.effectiveRate, meta)} ${unitLabel(meta, lang)}`}
              note={`FCC ${fcc || "0"}% − ${cashback || "0"}%`}
              winner={winnerIsCard}
              badge={t(lang, "betterChoice")}
              tone="card"
            />
          </div>

          <div
            className="rounded-xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 px-3.5 py-2.5"
            data-testid="calc-verdict"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">{t(lang, "betterChoice")}</p>
            <p className="tnum mt-0.5 break-words text-sm font-bold text-emerald-900">{verdict}</p>
          </div>

          <p className="text-[11px] leading-relaxed text-slate-400">{t(lang, "calcNote")}</p>
        </div>
      </div>
    </SectionCard>
  );
}
