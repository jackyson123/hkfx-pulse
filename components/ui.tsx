"use client";

import type { ReactNode } from "react";
import { CURRENCY_SYMBOLS, type CurrencyCode } from "@/lib/currencies";
import { fmtSignedPct, percentileWidth } from "@/lib/format";
import type { Lang } from "@/lib/i18n";
import type { PercentileBand } from "@/lib/fx";
import type { RatesMode } from "@/lib/types";

export function CurrencyBadge({ code, size = "md" }: { code: CurrencyCode; size?: "sm" | "md" | "lg" }) {
  const dims =
    size === "lg"
      ? "h-10 w-10 rounded-xl text-xs"
      : size === "sm"
        ? "h-6 w-6 rounded-md text-[9px]"
        : "h-8 w-8 rounded-lg text-[10px]";
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center bg-gradient-to-br from-slate-50 to-slate-100 font-bold tracking-tight text-slate-600 ring-1 ring-inset ring-slate-200/80 ${dims}`}
    >
      {CURRENCY_SYMBOLS[code]}
    </span>
  );
}

export function SectionCard({
  children,
  className = "",
  id,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`card ${className}`}>
      {children}
    </section>
  );
}

export function SectionHeading({
  title,
  lead,
  right,
}: {
  title: string;
  lead?: string;
  right?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-lg font-semibold tracking-tight text-slate-900">{title}</h2>
        {lead ? <p className="mt-1 text-sm text-slate-500">{lead}</p> : null}
      </div>
      {right ? <div className="shrink-0">{right}</div> : null}
    </div>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = "md",
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  size?: "sm" | "md";
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex items-center gap-0.5 rounded-xl border border-slate-200 bg-slate-50 p-0.5"
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={`rounded-[10px] font-semibold transition ${
              size === "sm" ? "px-2.5 py-1 text-[11px]" : "px-3 py-1.5 text-xs"
            } ${
              active
                ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function ChangePill({ value, label }: { value: number | null; label?: string }) {
  const isUp = value !== null && value > 0;
  const isDown = value !== null && value < 0;
  const tone = isUp
    ? "border-rose-100 bg-rose-50 text-rose-600"
    : isDown
      ? "border-emerald-100 bg-emerald-50 text-emerald-700"
      : "border-slate-200 bg-slate-50 text-slate-500";
  return (
    <span className={`chip tnum ${tone}`}>
      {label ? <span className="font-normal opacity-70">{label}</span> : null}
      <span>{fmtSignedPct(value)}</span>
    </span>
  );
}

const bandTone: Record<PercentileBand, { text: string; bar: string; chip: string }> = {
  low: {
    text: "text-emerald-700",
    bar: "bg-emerald-500",
    chip: "border-emerald-100 bg-emerald-50 text-emerald-700",
  },
  mid: {
    text: "text-slate-600",
    bar: "bg-slate-400",
    chip: "border-slate-200 bg-slate-50 text-slate-600",
  },
  high: {
    text: "text-rose-600",
    bar: "bg-rose-400",
    chip: "border-rose-100 bg-rose-50 text-rose-600",
  },
};

export function PercentileBar({
  percentile,
  band,
  label,
}: {
  percentile: number | null;
  band: PercentileBand;
  label?: string;
}) {
  const tone = bandTone[band];
  return (
    <div className="w-full">
      {label ? (
        <div className="mb-1 flex items-center justify-between text-[11px] font-medium text-slate-500">
          <span>{label}</span>
          <span className={`tnum font-semibold ${tone.text}`}>
            {percentile === null ? "—" : `P${Math.round(percentile)}`}
          </span>
        </div>
      ) : null}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all duration-500 ${tone.bar}`}
          style={{ width: `${percentileWidth(percentile)}%` }}
        />
      </div>
    </div>
  );
}

export function BandChip({
  band,
  low,
  mid,
  high,
}: {
  band: PercentileBand;
  low: string;
  mid: string;
  high: string;
}) {
  const tone = bandTone[band];
  return (
    <span className={`chip ${tone.chip}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${tone.bar}`} aria-hidden />
      {band === "low" ? low : band === "high" ? high : mid}
    </span>
  );
}

export function ModeBadge({ mode, lang }: { mode: RatesMode; lang: Lang }) {
  const map: Record<RatesMode, { label: string; tone: string }> = {
    live: { label: lang === "zh" ? "即時" : "Live", tone: "border-emerald-200 bg-emerald-50 text-emerald-700" },
    cache: { label: lang === "zh" ? "快取" : "Cached", tone: "border-sky-200 bg-sky-50 text-sky-700" },
    fallback: {
      label: lang === "zh" ? "離線存檔" : "Offline snapshot",
      tone: "border-amber-200 bg-amber-50 text-amber-700",
    },
  };
  const item = map[mode];
  return (
    <span className={`chip ${item.tone}`}>
      <span className="relative flex h-1.5 w-1.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-40" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-current" />
      </span>
      {item.label}
    </span>
  );
}
