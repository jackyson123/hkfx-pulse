import { expect, test, type Page } from "@playwright/test";

type Collected = {
  consoleErrors: string[];
  pageErrors: string[];
  failedRequests: string[];
};

function collect(page: Page): Collected {
  const collected: Collected = { consoleErrors: [], pageErrors: [], failedRequests: [] };
  page.on("console", (message) => {
    if (message.type() === "error") collected.consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => collected.pageErrors.push(error.message));
  page.on("requestfailed", (request) => {
    const failure = request.failure()?.errorText ?? "unknown";
    if (failure.includes("ERR_ABORTED")) return;
    collected.failedRequests.push(`${request.url()} — ${failure}`);
  });
  return collected;
}

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return { scrollWidth: doc.scrollWidth, clientWidth: doc.clientWidth };
  });
  expect(
    overflow.scrollWidth,
    `page scrollWidth ${overflow.scrollWidth} exceeds viewport ${overflow.clientWidth}`,
  ).toBeLessThanOrEqual(overflow.clientWidth + 1);
}

async function expectCleanConsole(collected: Collected) {
  expect(collected.consoleErrors, `console errors: ${collected.consoleErrors.join(" | ")}`).toEqual([]);
  expect(collected.pageErrors, `page errors: ${collected.pageErrors.join(" | ")}`).toEqual([]);
  expect(collected.failedRequests, `failed requests: ${collected.failedRequests.join(" | ")}`).toEqual([]);
}

test.describe("HKFX Pulse dashboard", () => {
  test("renders live HKMA rates, charts and calculator cleanly", async ({ page }) => {
    const collected = collect(page);

    await page.goto("/", { waitUntil: "networkidle" });

    // Top bar + hero
    await expect(page.locator("h1")).toContainText("HKFX Pulse");
    await expect(page.getByText("今日換錢，邊隻最抵？")).toBeVisible();
    await expect(page.getByRole("button", { name: /重新抓取 HKMA 數據/ })).toBeVisible();

    // Popular grid with real quotes
    for (const code of ["JPY", "CNY", "TWD", "KRW", "THB", "GBP", "EUR", "USD"]) {
      const card = page.getByTestId(`currency-card-${code}`);
      await expect(card).toBeVisible();
      await expect(card).toContainText("HK$");
    }

    // Selecting TWD switches the trend panel
    await page.getByTestId("currency-card-TWD").click();
    const trend = page.locator("#trend");
    await expect(trend).toContainText("TWD");
    await expect(trend.locator(".recharts-surface").first()).toBeVisible();

    // Period switch keeps the chart alive
    await trend.getByRole("tab", { name: "1 年" }).click();
    await expect(trend.locator(".recharts-surface").first()).toBeVisible();
    await trend.getByRole("tab", { name: "30 日" }).click();

    // Calculator responds to a mode change
    const verdict = page.getByTestId("calc-verdict");
    await expect(verdict).toContainText("慳");
    const foreignBig = await verdict.textContent();
    await page.getByRole("tab", { name: "我得港元預算" }).click();
    await expect(page.getByTestId("calc-verdict")).not.toHaveText(foreignBig ?? "");

    // Cheat sheet renders numeric conversions
    await expect(page.getByRole("table").first()).toContainText("10,000");
    await expect(page.getByRole("table").first()).toContainText("HK$");

    // Watchlist persists across a reload
    await page.getByLabel(/目標價/).fill("4.5");
    await page.getByLabel("備忘（例如：去大阪前）").fill("E2E target");
    await page.getByRole("button", { name: "加入" }).click();
    await expect(page.getByText("E2E target")).toBeVisible();
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByText("E2E target")).toBeVisible();

    // Language toggle
    await page.getByRole("button", { name: "EN", exact: true }).click();
    await expect(page.locator("h1")).toContainText("HKFX Pulse");
    await expect(page.getByText("Where does the HKD go furthest today?")).toBeVisible();
    await page.getByRole("button", { name: "繁中", exact: true }).click();
    await expect(page.getByText("今日換錢，邊隻最抵？")).toBeVisible();

    // Refresh hits the API and keeps the page intact
    const refreshResponse = page.waitForResponse(
      (response) => response.url().includes("/api/rates?refresh=1") && response.status() === 200,
    );
    await page.getByRole("button", { name: /重新抓取 HKMA 數據/ }).click();
    await refreshResponse;
    await expect(page.getByTestId("currency-card-JPY")).toContainText("HK$");

    await expectNoHorizontalOverflow(page);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(400);
    await expectNoHorizontalOverflow(page);

    await expectCleanConsole(collected);
  });

  test("API route serves normalised HKMA rows", async ({ request }) => {
    const response = await request.get("/api/rates");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/json");
    const body = await response.json();
    expect(["live", "cache", "fallback"]).toContain(body.mode);
    expect(body.observationDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(body.rows.length).toBeGreaterThan(200);
    expect(body.rows[0].date >= body.rows[1].date).toBeTruthy();
    expect(typeof body.latest.JPY).toBe("number");
    expect(typeof body.latest.USD).toBe("number");
    expect(body.rows[0].rates.JPY).toBeGreaterThan(0);
    expect(body.neeri === null || typeof body.neeri === "number").toBeTruthy();
  });

  test("mobile layout has no overflow and cards stay tappable", async ({ page, isMobile }) => {
    test.skip(!isMobile, "mobile project only");
    const collected = collect(page);
    await page.goto("/", { waitUntil: "networkidle" });

    await page.getByTestId("currency-card-JPY").click();
    await expect(page.locator("#trend")).toBeInViewport();

    await expectNoHorizontalOverflow(page);
    await expectCleanConsole(collected);
  });
});
