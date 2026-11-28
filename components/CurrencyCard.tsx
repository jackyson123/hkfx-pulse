"use client";

import { CURRENCIES, type CurrencyCode } from "@/lib/currencies";
import { rateHeadline, ratePerUnitText, unitLabel } from "@/lib/format";
import { t, type Lang } from "@/lib/i18n";
import type { CurrencySnapshot } from "@/lib/stats";
import { BandChip, ChangePill, CurrencyBadge, PercentileBar } from "./ui";

export default function CurrencyCard({
  code,
  snapshot,
  lang,
  selected,
  onSelect,
}: {
  code: CurrencyCode;
  snapshot: CurrencySnapshot;
  lang: Lang;
  selected: boolean;
  onSelect: (code: CurrencyCode) => void;
}) {
  const meta = CURRENCIES[code];
  return (
    <button
      type="button"
      onClick={() => onSelect(code)}
      aria-pressed={selected}
      data-testid={`currency-card-${code}`}
      className={`group card w-full p-3 text-left transition duration-200 hover:-translate-y-0.5 hover:shadow-cardHover ${
        selected ? "ring-2 ring-emerald-500/70 ring-offset-1" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <CurrencyBadge code={code} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold tracking-tight text-slate-900">{meta.code}</span>
            </div>
            <p className="truncate text-[11px] text-slate-500">{lang === "zh" ? meta.nameZh : meta.nameEn}</p>
          </div>
        </div>
        <BandChip
          band={snapshot.band}
          low={t(lang, "lowWaterShort")}
          mid={t(lang, "midRangeShort")}
          high={t(lang, "highWaterShort")}
        />
      </div>

      <div className="mt-2.5">
        <div className="flex items-baseline gap-1">
          <span className="tnum text-xl font-bold tracking-tight text-slate-900">
            {rateHeadline(snapshot.rate, meta)}
          </span>
        </div>
        <p className="mt-0.5 text-[11px] text-slate-500">{unitLabel(meta, lang)}</p>
        <p className="tnum text-[11px] text-slate-400">{ratePerUnitText(snapshot.rate, meta)}</p>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1">
        <ChangePill value={snapshot.change30} label={t(lang, "change30")} />
        <ChangePill value={snapshot.change90} label={t(lang, "change90")} />
      </div>

      <div className="mt-2.5">
        <PercentileBar
          percentile={snapshot.percentile90}
          band={snapshot.band}
          label={t(lang, "percentile90Label")}
        />
      </div>
    </button>
  );
}
