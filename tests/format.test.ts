import { describe, expect, it } from "vitest";
import { CURRENCIES } from "@/lib/currencies";
import { fmtDate, fmtHkd, fmtNumber, fmtSignedPct, rateHeadline, ratePerUnitText, unitLabel } from "@/lib/format";

describe("number formatting", () => {
  it("formats HKD with grouped thousands", () => {
    expect(fmtHkd(1234.5)).toBe("HK$1,234.50");
    expect(fmtHkd(0, 0)).toBe("HK$0");
    expect(fmtHkd(null)).toBe("HK$—");
    expect(fmtNumber(1234567.891, 2)).toBe("1,234,567.89");
  });

  it("keeps tiny percentage moves unsigned instead of -0.0%", () => {
    expect(fmtSignedPct(0.02)).toBe("0.0%");
    expect(fmtSignedPct(-0.04)).toBe("0.0%");
    expect(fmtSignedPct(1.25)).toBe("+1.3%");
    expect(fmtSignedPct(-0.64)).toBe("-0.6%");
    expect(fmtSignedPct(null)).toBe("—");
  });
});

describe("Hong Kong quote conventions", () => {
  it("scales JPY, KRW and IDR quotes", () => {
    expect(rateHeadline(0.049745, CURRENCIES.JPY)).toBe("HK$4.97");
    expect(rateHeadline(0.005881, CURRENCIES.KRW)).toBe("HK$5.88");
    expect(rateHeadline(0.00043285, CURRENCIES.IDR)).toBe("HK$4.33");
  });

  it("keeps per-1-unit quotes for reference", () => {
    expect(ratePerUnitText(0.049745, CURRENCIES.JPY)).toBe("HK$0.0497 / JPY");
    expect(ratePerUnitText(7.8455, CURRENCIES.USD)).toBe("HK$7.8455 / USD");
    expect(ratePerUnitText(0.00043285, CURRENCIES.IDR)).toBe("HK$0.0004329 / IDR");
  });

  it("labels the display unit in both languages", () => {
    expect(unitLabel(CURRENCIES.JPY, "zh")).toBe("每 100 JPY");
    expect(unitLabel(CURRENCIES.USD, "zh")).toBe("每 1 USD");
    expect(unitLabel(CURRENCIES.KRW, "en")).toBe("per 1,000 KRW");
  });

  it("handles missing values", () => {
    expect(rateHeadline(null, CURRENCIES.JPY)).toBe("—");
    expect(ratePerUnitText(Number.NaN, CURRENCIES.JPY)).toBe("—");
  });
});

describe("date formatting", () => {
  it("renders the HKMA observation date without timezone drift", () => {
    expect(fmtDate("2026-10-31", "en")).toContain("2026");
    expect(fmtDate("2026-10-31", "zh")).toContain("2026");
    expect(fmtDate("", "zh")).toBe("—");
  });
});
