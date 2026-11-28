"use client";

import { fmtDate, fmtSignedPct } from "@/lib/format";
import { LANGS, t, type Lang } from "@/lib/i18n";
import type { RatesPayload } from "@/lib/types";
import { ModeBadge } from "./ui";

function RefreshIcon({ spinning }: { spinning: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`h-4 w-4 ${spinning ? "animate-spin" : ""}`}
      aria-hidden
    >
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <path d="M21 3v6h-6" />
    </svg>
  );
}

export default function TopBar({
  lang,
  onLangChange,
  payload,
  onRefresh,
  refreshing,
}: {
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  payload: RatesPayload;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const neeriChange =
    payload.neeri !== null && payload.neeriPrev !== null && payload.neeriPrev !== 0
      ? ((payload.neeri - payload.neeriPrev) / payload.neeriPrev) * 100
      : null;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span
            aria-hidden
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-[13px] font-bold text-white shadow-sm"
          >
            HK$
          </span>
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <h1 className="truncate text-[15px] font-bold tracking-tight text-slate-900">
                {t(lang, "appName")}
              </h1>
              <span className="hidden text-[11px] font-medium text-emerald-700 sm:inline">HKMA</span>
            </div>
            <p className="truncate text-[11px] text-slate-500">{t(lang, "tagline")}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <span
            className="chip tnum hidden border-indigo-100 bg-indigo-50 text-indigo-700 md:inline-flex"
            title={t(lang, "neeriFull")}
          >
            <span className="font-semibold">{t(lang, "neeri")}</span>
            <span>{payload.neeri === null ? "—" : payload.neeri.toFixed(1)}</span>
            <span className={neeriChange !== null && neeriChange < 0 ? "text-emerald-600" : "text-indigo-500"}>
              {fmtSignedPct(neeriChange, 1)}
            </span>
          </span>

          <span className="chip hidden border-slate-200 bg-white text-slate-600 lg:inline-flex">
            <span className="text-slate-400">{t(lang, "observation")}</span>
            <span className="tnum font-semibold text-slate-700">{fmtDate(payload.observationDate, lang)}</span>
          </span>

          <ModeBadge mode={payload.mode} lang={lang} />

          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            aria-label={t(lang, "refreshAria")}
            title={t(lang, "refreshAria")}
            className="btn px-2.5 py-2"
          >
            <RefreshIcon spinning={refreshing} />
            <span className="hidden text-xs sm:inline">{refreshing ? t(lang, "refreshing") : t(lang, "refresh")}</span>
          </button>

          <div
            role="group"
            aria-label={t(lang, "tabsAria")}
            className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5"
          >
            {LANGS.map((item) => {
              const active = item.code === lang;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => onLangChange(item.code)}
                  aria-pressed={active}
                  className={`rounded-[10px] px-2.5 py-1 text-[11px] font-semibold transition ${
                    active
                      ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex w-full items-center gap-1.5 overflow-x-auto pb-0.5 md:hidden">
          <span className="chip tnum border-indigo-100 bg-indigo-50 text-indigo-700">
            <span className="font-semibold">{t(lang, "neeri")}</span>
            <span>{payload.neeri === null ? "—" : payload.neeri.toFixed(1)}</span>
            <span>{fmtSignedPct(neeriChange, 1)}</span>
          </span>
          <span className="chip whitespace-nowrap border-slate-200 bg-white text-slate-600">
            <span className="text-slate-400">{t(lang, "observation")}</span>
            <span className="tnum font-semibold text-slate-700">{fmtDate(payload.observationDate, lang)}</span>
          </span>
        </div>
      </div>
    </header>
  );
}
