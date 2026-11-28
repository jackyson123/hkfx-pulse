import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HKFX Pulse — 港元匯率．旅遊換錢實況通",
  description:
    "香港金管局每日港元匯率與 NEERI：17 種貨幣走勢、90 日價位分位、信用卡手續費同找換店價差即時比較。",
  applicationName: "HKFX Pulse",
  keywords: ["HKD", "exchange rate", "HKMA", "港元", "匯率", "旅遊", "NEERI"],
  authors: [{ name: "Jacky", url: "https://github.com/jackyson123" }],
  openGraph: {
    title: "HKFX Pulse — 港元匯率．旅遊換錢實況通",
    description: "HKMA 每日港元匯率、90 日價位分位、信用卡 vs 找換店實質成本比較。",
    type: "website",
    locale: "zh_HK",
  },
};

export const viewport: Viewport = {
  themeColor: "#059669",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-HK">
      <body>{children}</body>
    </html>
  );
}
