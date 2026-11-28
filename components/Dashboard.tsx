"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CURRENCY_CODES, type CurrencyCode } from "@/lib/currencies";
import { LANG_KEY } from "@/lib/watchlist";
import { t, type Lang } from "@/lib/i18n";
import { snapshotAll } from "@/lib/stats";
import type { RatesPayload } from "@/lib/types";
import Calculator from "./Calculator";
import CheatSheet from "./CheatSheet";
import Footer from "./Footer";
import Hero from "./Hero";
import PopularGrid from "./PopularGrid";
import TopBar from "./TopBar";
import Watchlist from "./Watchlist";

const TrendPanel = dynamic(() => import("./TrendPanel"), {
  ssr: false,
  loading: () => (
    <div className="card h-[430px] animate-pulse bg-white/60" aria-hidden />
  ),
});

export default function Dashboard({ initial }: { initial: RatesPayload }) {
  const [lang, setLang] = useState<Lang>("zh");
  const [payload, setPayload] = useState<RatesPayload>(initial);
  const [selected, setSelected] = useState<CurrencyCode>("JPY");
  const [showAll, setShowAll] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LANG_KEY);
      if (saved === "zh" || saved === "en") setLang(saved);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-HK" : "en";
    try {
      window.localStorage.setItem(LANG_KEY, lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  const snapshots = useMemo(() => snapshotAll(payload.rows, CURRENCY_CODES), [payload.rows]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      const response = await fetch("/api/rates?refresh=1", { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = (await response.json()) as RatesPayload;
      if (!data || !Array.isArray(data.rows) || data.rows.length === 0) throw new Error("empty payload");
      setPayload(data);
    } catch {
      setError(t(lang, "errorLoad"));
    } finally {
      setRefreshing(false);
    }
  }, [lang]);

  const selectCurrency = useCallback((code: CurrencyCode) => {
    setSelected(code);
    if (typeof window !== "undefined" && window.matchMedia("(max-width: 1023px)").matches) {
      requestAnimationFrame(() => {
        document.getElementById("trend")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }, []);

  return (
    <>
      <TopBar
        lang={lang}
        onLangChange={setLang}
        payload={payload}
        onRefresh={refresh}
        refreshing={refreshing}
      />

      <main className="mx-auto max-w-6xl space-y-3.5 px-3.5 py-4 sm:px-6 sm:py-5">
        <Hero lang={lang} payload={payload} snapshots={snapshots} />

        {payload.mode === "fallback" && payload.note ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-[12px] text-amber-800">
            {lang === "zh" ? "HKMA 暫時連不上，以下為內置存檔數據：" : "HKMA is unreachable; showing the bundled snapshot: "}
            {payload.note}
          </div>
        ) : null}

        {error ? (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-[12px] font-medium text-rose-700">
            {error}
          </div>
        ) : null}

        <PopularGrid
          lang={lang}
          snapshots={snapshots}
          selected={selected}
          onSelect={selectCurrency}
          showAll={showAll}
          onToggleAll={() => setShowAll((value) => !value)}
        />

        <TrendPanel lang={lang} rows={payload.rows} code={selected} onCodeChange={setSelected} />

        <Calculator lang={lang} snapshots={snapshots} />

        <div className="grid gap-3.5 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
          <CheatSheet lang={lang} code={selected} snapshots={snapshots} />
          <Watchlist lang={lang} snapshots={snapshots} defaultCode={selected} />
        </div>

        <Footer lang={lang} payload={payload} />
      </main>
    </>
  );
}
