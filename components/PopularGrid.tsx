"use client";

import { CURRENCY_CODES, POPULAR_CODES, type CurrencyCode } from "@/lib/currencies";
import { t, type Lang } from "@/lib/i18n";
import type { CurrencySnapshot } from "@/lib/stats";
import CurrencyCard from "./CurrencyCard";
import { SectionCard, SectionHeading } from "./ui";

export default function PopularGrid({
  lang,
  snapshots,
  selected,
  onSelect,
  showAll,
  onToggleAll,
}: {
  lang: Lang;
  snapshots: Record<string, CurrencySnapshot>;
  selected: CurrencyCode;
  onSelect: (code: CurrencyCode) => void;
  showAll: boolean;
  onToggleAll: () => void;
}) {
  const codes = showAll ? CURRENCY_CODES : POPULAR_CODES;
  return (
    <SectionCard className="p-4 sm:p-5">
      <SectionHeading
        title={t(lang, "popularTitle")}
        lead={t(lang, "popularLead")}
        right={
          <button type="button" onClick={onToggleAll} className="btn px-3 py-1.5 text-xs">
            {showAll ? t(lang, "popularTitle") : t(lang, "allCurrencies")}
            <span aria-hidden className="text-slate-400">
              {showAll ? "↑" : "↓"}
            </span>
          </button>
        }
      />
      <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {codes.map((code) => {
          const snapshot = snapshots[code];
          if (!snapshot) return null;
          return (
            <CurrencyCard
              key={code}
              code={code}
              snapshot={snapshot}
              lang={lang}
              selected={selected === code}
              onSelect={onSelect}
            />
          );
        })}
      </div>
    </SectionCard>
  );
}
