# HKFX Pulse · 港元匯率．旅遊換錢實況通

[![Next.js](https://img.shields.io/badge/Next.js-15.5-000?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-087ea4?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-06b6d4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-emerald)](LICENSE)
[![Live](https://img.shields.io/badge/Live-hkfx--pulse.vercel.app-000?logo=vercel&logoColor=white)](https://hkfx-pulse.vercel.app)

**Live demo → [hkfx-pulse.vercel.app](https://hkfx-pulse.vercel.app)**（Vercel Functions 跑 `hkg1` 香港區）

香港金管局（HKMA）每日港元匯率儀表板：17 種貨幣的即時價位、90 日歷史分位、走勢圖，
同一個雙向兌換計算機，直接比較「銀行電匯／找換店價差」同「信用卡海外簽賬手續費（FCC）＋回贈」
邊個真正抵。**HKMA official daily HKD rates, 90-day percentiles, trends, and a card-vs-money-changer calculator.**

![HKFX Pulse desktop](docs/screenshot-desktop.png)

## 功能 Features

- **熱門旅遊貨幣一覽** — JPY、CNY、TWD、KRW、THB、GBP、EUR、USD 八張快卡，每張顯示最新價、30 日／90 日變化、90 日價位分位徽章（近 90 日低水／中性／偏高）。一鍵展開全部 17 種貨幣。
- **互動走勢圖（Recharts）** — 點任何貨幣即切換 30 日 / 90 日 / 1 年走勢，附期內高、低、平均、現價分位同分位條。
- **雙向兌換 × 手續費比較** — 輸入外幣金額（或港元預算），即時比較：
  - 銀行電匯／找換店：中間價 + 自訂價差（預設 0.6%）
  - 信用卡：FCC 1.95%（或 0% 免手續費）減自訂回贈
  - 直接顯示實付港元、實際兌換價、差額同百分比，講明邊個幫你慳幾多。
- **旅遊速查表** — 100 / 500 / 1,000 / 5,000 / 10,000 外幣 → 港元，另附 HK$1,000 / 5,000 / 10,000 → 外幣反向表。
- **目標價與備忘** — 記低心水價（儲存在 `localStorage`），到價即標示，唔使日日開計算機。
- **HKMA 實時數據 + 離線存檔** — 伺服器端 Route Handler 直接抓 HKMA Open API，10 分鐘記憶體快取、`?refresh=1` 強制更新；HKMA 連不上時自動用內置存檔，並清楚標示 `live / cached / offline snapshot` 同真實 `end_of_day` 觀察日。
- **EN / 繁中 雙語介面**、響應式版面（1440 / 980 / 390 全測試）、tabular numbers、無 console error。

## 截圖 Screenshots

| Desktop 1440×900 | Mobile 390×844 |
| --- | --- |
| ![desktop](docs/screenshot-desktop.png) | ![mobile](docs/screenshot-mobile.png) |

## 資料來源 Data

| 項目 | 內容 |
| --- | --- |
| API | [`HKMA ER-EERI daily`](https://api.hkma.gov.hk/public/market-data-and-statistics/monthly-statistical-bulletin/er-ir/er-eeri-daily) |
| 報價 | HKD per 1 unit of foreign currency（例如 `jpy: 0.049745`）|
| 貨幣 | JPY · CNY · TWD · KRW · THB · GBP · EUR · USD · AUD · CAD · SGD · CHF · MYR · PHP · INR · IDR · ZAR |
| NEERI | `neeri_2020_trade_wgt`（2020 貿易加權名義有效匯率指數）|
| 歷史 | 最多 420 個交易日（`?pagesize=420`），用於 30 日／90 日／1 年走勢 |

香港慣用報價會按貨幣放大顯示，同時保留每 1 單位價格：

- JPY 每 100 日圓（HK$4.97 / 100 JPY，即 HK$0.049745 / JPY）
- KRW 每 1,000 韓元
- IDR 每 10,000 印尼盾
- 其餘貨幣每 1 單位（4 位小數）

### 計算機公式

```
找換店／銀行   = 外幣金額 × 中間價 × (1 + 價差%)
信用卡         = 外幣金額 × 中間價 × (1 + FCC%) × (1 − 回贈%)
實際兌換價     = 實付港元 ÷ 外幣金額
```

「我得港元預算」模式反過來計算每個渠道可換到幾多外幣，並以今日中間價折算慳幾多港元。
未計 ATM 提款費、發卡行附加費或商戶 DCC 加價。

## 開始使用 Getting started

```bash
npm ci
npm run dev        # http://localhost:3000
npm run build      # production build
npm start          # production server
```

### 測試 Tests

```bash
npm run typecheck  # tsc --noEmit
npm run lint       # eslint .
npm test           # Vitest：34 個單元測試（FX 數學、放大單位、分位、渠道比較、watchlist、格式化）
npx playwright test  # E2E：1440×900 / 980×1400 / 390×844
```

Playwright 於 production `next start` 上跑，檢查零 console error、零 page error、零 failed request、無橫向溢出，
並驗證 17 張貨幣卡、走勢圖切換、計算機模式切換、速查表、watchlist 持久化、語言切換同 `/api/rates`。

## API

`GET /api/rates` — 回傳正規化後的每日匯率（新到舊）同最新值。

| 欄位 | 說明 |
| --- | --- |
| `mode` | `live`（剛抓 HKMA）· `cache`（10 分鐘內快取）· `fallback`（內置存檔）|
| `observationDate` | HKMA 最新 `end_of_day`（YYYY-MM-DD）|
| `fetchedAt` | 抓取時間（ISO，UTC）|
| `rows[]` | `{ date, rates: { JPY: 0.049745, … }, neeri }`，新到舊，最多 420 行 |
| `latest` | 每個貨幣最新值 |
| `neeri` / `neeriPrev` | NEERI 最新值同前一日值 |
| `stale` / `note` | 是否存檔數據及原因 |

`GET /api/rates?refresh=1` 會繞過快取，重新抓 HKMA。

## 部署 Deployment

Vercel（Function Region **hkg1** 香港），見 [`vercel.json`](vercel.json)：

```json
{ "framework": "nextjs", "regions": ["hkg1"] }
```

## 專案結構

```
app/
  api/rates/route.ts     # HKMA proxy + cache + fallback
  page.tsx               # server component（SSR 首屏即帶真數據）
components/              # TopBar / Hero / 卡片 / Recharts 走勢 / 計算機 / 速查表 / Watchlist
lib/
  hkma.ts                # 抓取、正規化、快取、存檔
  fx.ts                  # 匯率數學、分位、渠道比較（純函數，全部有測試）
  currencies.ts          # 17 種貨幣設定（顯示單位、小數、符號、地區）
  i18n.ts                # EN / 繁中字串
  format.ts / stats.ts / watchlist.ts / types.ts
data/fallback-rates.json # 內置離線存檔（320 個交易日）
tests/                   # Vitest
e2e/                     # Playwright
```

## 授權 License

[MIT](LICENSE) © 2026 Jacky

> 價格只作參考，並非投資或交易建議。實際兌換價以銀行／找換店／發卡機構為準。
