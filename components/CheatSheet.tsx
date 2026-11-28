"use client";

import { CURRENCIES, type CurrencyCode } from "@/lib/currencies";
import { fmtHkd, fmtNumber, fmtSignedPct, rateHeadline, unitLabel } from "@/lib/format";
import { t, type Lang } from "@/lib/i18n";
import type { CurrencySnapshot } from "@/lib/stats";
import { SectionCard, SectionHeading } from "./ui";

const AMOUNTS = [100, 500, 1000, 5000, 10000];
const HKD_STEPS = [1000, 5000, 10000];

export default function CheatSheet({
  lang,
  code,
  snapshots,
}: {
  lang: Lang;
  code: CurrencyCode;
  snapshots: Record<string, CurrencySnapshot>;
}) {
  const meta = CURRENCIES[code];
  const rate = snapshots[code]?.rate ?? null;

  return (
    <SectionCard className="p-4 sm:p-5">
      <SectionHeading
        title={`${t(lang, "cheatTitle")} · ${lang === "zh" ? meta.nameZh : meta.nameEn}`}
        lead={t(lang, "cheatLead")}
        right={
          <span className="chip tnum border-slate-200 bg-white text-slate-600">
            {rateHeadline(rate, meta)} <span className="text-slate-400">{unitLabel(meta, lang)}</span>
          </span>
        }
      />

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-400">
                <th scope="col" className="px-3 py-2 text-left font-semibold">
                  {t(lang, "cheatForeign")} ({code})
                </th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">
                  {t(lang, "cheatHkd")}
                </th>
              </tr>
            </thead>
            <tbody className="tnum divide-y divide-slate-100">
              {AMOUNTS.map((amount) => (
                <tr key={amount} className="transition hover:bg-emerald-50/40">
                  <td className="px-3 py-2 font-medium text-slate-700">{fmtNumber(amount, 0)}</td>
                  <td className="px-3 py-2 text-right font-semibold text-slate-900">
                    {rate === null ? "—" : fmtHkd(rate * amount, amount >= 10000 ? 0 : 2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-400">
                <th scope="col" className="px-3 py-2 text-left font-semibold">
                  HKD
                </th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">
                  {code}
                </th>
              </tr>
            </thead>
            <tbody className="tnum divide-y divide-slate-100">
              {HKD_STEPS.map((amount) => {
                const foreign = rate ? amount / rate : null;
                return (
                  <tr key={amount} className="transition hover:bg-indigo-50/40">
                    <td className="px-3 py-2 font-medium text-slate-700">{fmtHkd(amount, 0)}</td>
                    <td className="px-3 py-2 text-right font-semibold text-slate-900">
                      {foreign === null ? "—" : fmtNumber(foreign, foreign >= 1000 ? 0 : 2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <p className="mt-2.5 text-[11px] text-slate-400">{t(lang, "cheatNote")}</p>
      <p className="tnum mt-1 text-[11px] text-slate-500">
        {t(lang, "change30")} {fmtSignedPct(snapshots[code]?.change30 ?? null)} · {t(lang, "change90")}{" "}
        {fmtSignedPct(snapshots[code]?.change90 ?? null)}
      </p>
    </SectionCard>
  );
}
