import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { LIVE_LETTER, TEST_KEY, enterKey, fillSamples, mockAnthropic, mockAnthropicError } from "./helpers";

test.describe("bring your own key (Anthropic API mocked in the browser)", () => {
  test("live analysis streams progress, then the cover letter can be generated, copied and downloaded", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const requests = await mockAnthropic(page, { gate });

    await page.goto("./");
    await enterKey(page);
    await expect(page.getByTestId("key-button")).toContainText("Anahtar etkin");
    // The key lives in sessionStorage only.
    expect(await page.evaluate(() => sessionStorage.getItem("ka-api-key"))).toBe(TEST_KEY);
    expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(TEST_KEY);

    await fillSamples(page);
    await expect(page.getByText("Canlı analiz: Claude Opus 5.5")).toBeVisible();
    await page.getByTestId("analyze").click();

    // While the response is held back, the progress indicator is shown.
    const progress = page.getByTestId("analysis-progress");
    await expect(progress).toBeVisible();
    await expect(progress.getByRole("progressbar")).toBeVisible();
    release();

    const results = page.getByTestId("results");
    await expect(results).toHaveAttribute("data-source", "live");
    await expect(results.getByText("Canlı analiz", { exact: true })).toBeVisible();
    await expect(page.getByRole("img", { name: "Uyum skoru 81/100: Güçlü uyum" })).toBeVisible();
    await expect(page.getByTestId("usage")).toContainText("Claude Opus 5.5");
    await expect(page.getByTestId("input-warnings")).toContainText("veri olarak değerlendirildi");

    // The request went straight to the Anthropic API with the documented browser-access header.
    expect(requests).toHaveLength(1);
    const analysisRequest = requests[0]!;
    const headers = await analysisRequest.allHeaders();
    expect(headers["anthropic-dangerous-direct-browser-access"]).toBe("true");
    expect(headers["authorization"]).toBe(`Bearer ${TEST_KEY}`);
    expect(headers["anthropic-beta"]).toBe("server-side-fallback-2026-07-01");
    const body = analysisRequest.postDataJSON() as Record<string, unknown>;
    expect(body).toMatchObject({ model: "claude-opus-5-5", stream: true, max_tokens: 16000, fallbacks: "default" });
    expect(body.output_config).toMatchObject({ effort: "medium", format: { type: "json_schema" } });
    expect(JSON.stringify(body.messages)).toContain("<cv_document>");

    // Cover letter: generated live, editable, copyable and downloadable as PDF.
    await page.getByRole("tab", { name: /Ön yazı/ }).click();
    await expect(page.getByTestId("letter-text")).toHaveValue("");
    await page.getByTestId("letter-generate").click();
    await expect(page.getByTestId("letter-text")).toHaveValue(LIVE_LETTER);
    await expect(page.getByTestId("letter-status")).toHaveAttribute("data-status", "done");
    await expect(page.getByTestId("letter-status")).toContainText("Hazır");
    await expect(page.getByTestId("letter-usage")).toContainText("önbellekten okundu");
    expect(requests).toHaveLength(2);
    const letterBody = requests[1]!.postDataJSON() as { output_config: unknown; max_tokens: number };
    expect(letterBody).toMatchObject({ max_tokens: 4000, output_config: { effort: "low" } });

    await page.getByTestId("letter-text").fill(`${LIVE_LETTER}\n\nP.S. Düzenlendi.`);
    await page.getByTestId("letter-copy").click();
    await expect(page.getByTestId("letter-copy")).toContainText("Kopyalandı");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${LIVE_LETTER}\n\nP.S. Düzenlendi.`);

    const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("letter-pdf").click()]);
    expect(download.suggestedFilename()).toBe("on-yazi-rotaport-lojistik-teknolojileri.pdf");
    const pdf = await readFile((await download.path())!);
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(pdf.byteLength).toBeGreaterThan(5_000);
  });

  test("shows the progress of a streaming letter and can stop it", async ({ page }) => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    await page.goto("./");
    await page.getByTestId("try-demo").click();
    await enterKey(page);
    await mockAnthropic(page, { gate });

    await page.getByRole("tab", { name: /Ön yazı/ }).click();
    await page.getByRole("radio", { name: "English" }).check({ force: true });
    await page.getByTestId("letter-generate").click();
    await expect(page.getByTestId("letter-status")).toHaveAttribute("data-status", "thinking");
    await expect(page.getByTestId("letter-progress")).toBeVisible();
    await expect(page.getByTestId("letter-text")).toHaveAttribute("readonly", "");
    await page.getByTestId("letter-stop").click();
    await expect(page.getByTestId("letter-status")).toHaveAttribute("data-status", "empty");
    release();
    await expect(page.getByTestId("letter-generate")).toBeEnabled();
  });

  test("401: explains that the key is invalid", async ({ page }) => {
    await mockAnthropicError(page, 401, "authentication_error");
    await page.goto("./");
    await enterKey(page);
    await fillSamples(page);
    await page.getByTestId("analyze").click();
    const error = page.getByTestId("analysis-error");
    await expect(error).toHaveAttribute("data-code", "invalid_key");
    await expect(error).toContainText("API anahtarı geçersiz (401)");
    await expect(error).toContainText("req_e2e_error");
    await error.getByRole("button", { name: "API anahtarı gir" }).click();
    await expect(page.getByTestId("key-dialog")).toBeVisible();
    await page.getByTestId("key-forget").click();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("key-button")).toContainText("Demo modu");
    expect(await page.evaluate(() => sessionStorage.getItem("ka-api-key"))).toBeNull();
  });

  test("429: shows the rate limit with the retry-after hint", async ({ page }) => {
    await mockAnthropicError(page, 429, "rate_limit_error", { "retry-after": "30" });
    await page.goto("./");
    await enterKey(page);
    await fillSamples(page);
    await page.getByTestId("analyze").click();
    const error = page.getByTestId("analysis-error");
    await expect(error).toHaveAttribute("data-code", "rate_limited");
    await expect(error).toContainText("Yaklaşık 30 sn sonra tekrar deneyin.");
    await expect(error.getByRole("button", { name: "Tekrar dene" })).toBeVisible();
  });

  test("network failure: reports that the API could not be reached", async ({ page }) => {
    await page.route("https://api.anthropic.com/**", (route) => route.abort("internetdisconnected"));
    await page.goto("./");
    await enterKey(page);
    await fillSamples(page);
    await page.getByTestId("analyze").click();
    const error = page.getByTestId("analysis-error");
    await expect(error).toHaveAttribute("data-code", "network", { timeout: 20_000 });
    await expect(error).toContainText("Ağ hatası");
    // Back to the form with the texts intact.
    await error.getByRole("button", { name: "Geri" }).click();
    await expect(page.getByLabel("İlan metni")).toHaveValue(/Rotaport/);
  });
});
