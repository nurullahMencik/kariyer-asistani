import { expect, test } from "@playwright/test";
import { fillSamples } from "./helpers";

test.describe("demo mode", () => {
  test("shows the prepared result instantly, without calling the API", async ({ page }) => {
    const apiCalls: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("anthropic.com")) apiCalls.push(request.url());
    });

    await page.goto("./");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("CV'nizi ilana göre analiz edin, başvurunuzu güçlendirin");
    await page.getByTestId("try-demo").click();

    const results = page.getByTestId("results");
    await expect(results).toHaveAttribute("data-source", "demo");
    await expect(results.getByText("Örnek sonuç", { exact: true })).toBeVisible();
    await expect(page.getByRole("img", { name: "Uyum skoru 77/100: Güçlü uyum" })).toBeVisible();
    await expect(page.getByTestId("score-band")).toHaveText("Güçlü uyum");
    await expect(page.getByRole("meter", { name: "Teknik beceriler" })).toHaveAttribute("aria-valuenow", "84");
    // The results heading receives focus so keyboard and screen reader users land on it.
    await expect(page.getByRole("heading", { name: "Analiz sonuçları" })).toBeFocused();

    // Keyboard navigation between tabs (arrow keys, automatic activation).
    await page.getByRole("tab", { name: /Genel bakış/ }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: /Beceriler/ })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tab", { name: /Beceriler/ })).toBeFocused();
    const missing = page.getByTestId("missing-skills");
    await expect(missing.getByText("Microsoft Azure (App Service, Functions, Service Bus)")).toBeVisible();
    await expect(missing.getByText("Yüksek etki")).toBeVisible();

    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: /CV önerileri/ })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Sayfa yüklenme süresini iyileştirmek için performans çalışmaları yaptım.")).toBeVisible();

    await page.keyboard.press("End");
    await expect(page.getByRole("tab", { name: /Mülakat/ })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByTestId("interview-questions").locator("details")).toHaveCount(10);
    await page.getByRole("button", { name: "Tümünü aç" }).click();
    await expect(page.getByTestId("interview-questions").locator("details[open]")).toHaveCount(10);

    await page.keyboard.press("Home");
    await page.getByRole("tab", { name: /Ön yazı/ }).click();
    await expect(page.getByTestId("letter-text")).toHaveValue(/^Sayın İşe Alım Ekibi,/);
    await expect(page.getByTestId("letter-demo-note")).toBeVisible();

    // Demo mode switches between the prepared letters without an API key.
    await page.getByRole("radio", { name: "Samimi" }).check({ force: true });
    await page.getByTestId("letter-generate").click();
    await expect(page.getByTestId("letter-text")).toHaveValue(/^Merhaba Rotaport ekibi,/);

    expect(apiCalls).toEqual([]);
  });

  test("asks politely for a key when a live analysis is requested without one", async ({ page }) => {
    await page.goto("./");
    await fillSamples(page);
    await expect(page.getByText("Anahtar girilmedi.", { exact: false })).toBeVisible();
    await page.getByTestId("analyze").click();

    const dialog = page.getByTestId("key-dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Canlı analiz için önce anahtarınızı girin.")).toBeVisible();
    await expect(dialog.getByText("Yalnız bu sekmenin sessionStorage alanında tutulur", { exact: false })).toBeVisible();

    // A malformed key is rejected before anything is stored.
    await dialog.getByTestId("key-input").fill("not-a-key");
    await dialog.getByTestId("key-save").click();
    await expect(dialog.getByText("Bu bir Anthropic API anahtarına benzemiyor", { exact: false })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId("analyze")).toBeFocused();

    // The example result is one click away.
    await page.getByRole("button", { name: "Örnek sonucu göster" }).click();
    await expect(page.getByTestId("results")).toHaveAttribute("data-source", "demo");
  });

  test("validates the input lengths before analyzing", async ({ page }) => {
    await page.goto("./");
    const cv = page.getByLabel("CV metni");
    await cv.fill("Kısa bir metin");
    await expect(page.getByText("En az 200 karakter gerekli.")).toBeVisible();
    await expect(page.getByTestId("cv-next")).toBeDisabled();

    await cv.fill("a".repeat(15_010));
    await expect(page.getByText("Sınırı 10 karakter aşıyor; lütfen kısaltın.")).toBeVisible();
    await expect(cv).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByTestId("cv-next")).toBeDisabled();
  });
});
