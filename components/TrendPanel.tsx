"use client";

import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CURRENCIES, CURRENCY_CODES, type CurrencyCode } from "@/lib/currencies";
import { summarizeSeries } from "@/lib/fx";
import {
  fmtDate,
  fmtNumber,
  fmtPct,
  fmtSignedPct,
  percentileWidth,
  rateHeadline,
  ratePerUnitText,
  unitLabel,
} from "@/lib/format";
import { t, type Lang } from "@/lib/i18n";
import type { DailyRow } from "@/lib/types";
import { CurrencyBadge, PercentileBar, SectionCard, Segmented } from "./ui";
type Period = "30d" | "90d" | "1y";

const PERIOD_DAYS: Record<Period, number> = { "30d": 30, "90d": 90, "1y": 365 };

function ChartTooltip({
  active,
  payload,
  code,
  lang,
}: {
  active?: boolean;
  payload?: Array<{ payload?: { date: string; value: number } }>;
  code: CurrencyCode;
  lang: Lang;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;
  const meta = CURRENCIES[code];
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 px-3 py-2 shadow-card backdrop-blur">
      <p className="text-[11px] font-medium text-slate-500">{fmtDate(point.date, lang)}</p>
      <p className="tnum mt-0.5 text-sm font-bold text-slate-900">
        {rateHeadline(point.value, meta)} <span className="text-[11px] font-medium text-slate-500">{unitLabel(meta, lang)}</span>
      </p>
      <p className="tnum text-[11px] text-slate-400">{ratePerUnitText(point.value, meta)}</p>
    </div>
  );
}

export default function TrendPanel({
  lang,
  rows,
  code,
  onCodeChange,
}: {
  lang: Lang;
  rows: DailyRow[];
  code: CurrencyCode;
  onCodeChange: (code: CurrencyCode) => void;
}) {
  const [period, setPeriod] = useState<Period>("90d");
  const meta = CURRENCIES[code];
  const stats = useMemo(() => summarizeSeries(rows, code, PERIOD_DAYS[period]), [rows, code, period]);

  const chartData = useMemo(() => stats.points, [stats.points]);
  const tick = (value: number) => fmtNumber(value * meta.unit, meta.unit === 1 ? 2 : 2);

  return (
    <SectionCard className="p-4 sm:p-5" id="trend">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <CurrencyBadge code={code} size="lg" />
          <div>
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <h2 className="text-lg font-semibold tracking-tight text-slate-900">
                {meta.code} · {lang === "zh" ? meta.nameZh : meta.nameEn}
              </h2>
              <span className="text-[11px] text-slate-400">{lang === "zh" ? meta.regionZh : meta.regionEn}</span>
            </div>
            <p className="tnum text-sm text-slate-500">
              {t(lang, "current")} {rateHeadline(stats.current, meta)}{" "}
              <span className="text-[11px]">{unitLabel(meta, lang)}</span>
              <span className="mx-1.5 text-slate-300">·</span>
              <span
                className={`text-xs font-semibold ${
                  stats.changePct === null ? "text-slate-400" : stats.changePct < 0 ? "text-emerald-600" : "text-rose-500"
                }`}
              >
                {fmtSignedPct(stats.changePct)} {t(lang, period === "30d" ? "day30" : period === "90d" ? "day90" : "year1")}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="trend-currency">
            {t(lang, "selectCurrency")}
          </label>
          <select
            id="trend-currency"
            value={code}
            onChange={(event) => onCodeChange(event.target.value as CurrencyCode)}
            className="field w-auto min-w-[7.5rem] py-1.5 text-xs font-semibold"
          >
            {CURRENCY_CODES.map((item) => (
              <option key={item} value={item}>
                {item} · {lang === "zh" ? CURRENCIES[item].nameZh : CURRENCIES[item].nameEn}
              </option>
            ))}
          </select>
          <Segmented<Period>
            ariaLabel={t(lang, "trendTitle")}
            value={period}
            onChange={setPeriod}
            options={[
              { value: "30d", label: t(lang, "day30") },
              { value: "90d", label: t(lang, "day90") },
              { value: "1y", label: t(lang, "year1") },
            ]}
          />
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { label: t(lang, "periodHigh"), value: rateHeadline(stats.high, meta) },
          { label: t(lang, "periodLow"), value: rateHeadline(stats.low, meta) },
          { label: t(lang, "periodAvg"), value: rateHeadline(stats.average, meta) },
          {
            label: t(lang, "percentileLabel"),
            value: stats.percentile === null ? "—" : `P${Math.round(stats.percentile)}`,
          },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{item.label}</p>
            <p className="tnum mt-0.5 text-sm font-bold text-slate-800">{item.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-3 h-[250px] w-full sm:h-[320px]" data-testid="trend-chart">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="fxArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#059669" stopOpacity={0.22} />
                <stop offset="100%" stopColor="#059669" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="date"
              tickFormatter={(value: string) => value.slice(5).replace("-", "/")}
              minTickGap={44}
              tick={{ fontSize: 11, fill: "#94a3b8" }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              domain={["auto", "auto"]}
              tickFormatter={tick}
              width={56}
              tick={{ fontSize: 11, fill: "#94a3b8" }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<ChartTooltip code={code} lang={lang} />} cursor={{ stroke: "#94a3b8", strokeDasharray: "3 3" }} />
            {stats.average !== null ? (
              <ReferenceLine
                y={stats.average}
                stroke="#818cf8"
                strokeDasharray="4 4"
                strokeWidth={1}
                ifOverflow="extendDomain"
              />
            ) : null}
            <Area
              type="monotone"
              dataKey="value"
              stroke="#059669"
              strokeWidth={2}
              fill="url(#fxArea)"
              dot={false}
              activeDot={{ r: 4, fill: "#059669", stroke: "#fff", strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-slate-400">
          {t(lang, "chartHint")} · {t(lang, "chartUp")}
        </p>
        <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
          <span aria-hidden className="inline-block h-px w-5 border-t border-dashed border-indigo-400" />
          {t(lang, "averageLine")}
        </span>
      </div>

      <div className="mt-3">
        <PercentileBar percentile={stats.percentile} band={stats.percentile === null ? "mid" : stats.percentile <= 30 ? "low" : stats.percentile >= 70 ? "high" : "mid"} label={t(lang, "percentileLabel")} />
      </div>

      <p className="sr-only">
        {meta.code} {fmtPct(stats.changePct)} · {percentileWidth(stats.percentile).toFixed(0)}
      </p>
    </SectionCard>
  );
}
