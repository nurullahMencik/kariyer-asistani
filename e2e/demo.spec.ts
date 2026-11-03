import { expect, test } from "@playwright/test";
import { CUSTOM_CV, CUSTOM_JOB, trackExternalRequests, useLexicalMode } from "./helpers";

test.describe("on-device analysis", () => {
  test.beforeEach(async ({ page }) => {
    await useLexicalMode(page);
  });

  test("the example is analysed live by the engine, with no network request leaving the page", async ({ page }) => {
    const external = trackExternalRequests(page);
    await page.goto("./");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("CV'nizi ilana göre analiz edin, başvurunuzu güçlendirin");
    await expect(page.getByTestId("privacy-badge")).toHaveText("Cihazınızda çalışır");
    await page.getByTestId("try-demo").click();

    const results = page.getByTestId("results");
    await expect(results).toHaveAttribute("data-sample", "true");
    await expect(page.getByTestId("result-mode")).toHaveAttribute("data-mode", "lexical");
    await expect(page.getByTestId("result-duration")).toContainText("cihazınızda hesaplandı");
    await expect(page.getByRole("img", { name: /^Uyum skoru \d+\/100: .+ uyum$/ })).toBeVisible();
    await expect(page.getByRole("meter", { name: "Teknik beceriler" })).toHaveAttribute("aria-valuenow", /\d+/);
    // The results heading receives focus so keyboard and screen reader users land on it.
    await expect(page.getByRole("heading", { name: "Analiz sonuçları" })).toBeFocused();

    // Keyboard navigation between tabs (arrow keys, automatic activation).
    await page.getByRole("tab", { name: /Genel bakış/ }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: /Beceriler/ })).toHaveAttribute("aria-selected", "true");
    const missing = page.getByTestId("missing-skills");
    await expect(missing.getByText("Microsoft Azure", { exact: true })).toBeVisible();
    await expect(missing.getByText("Yüksek etki").first()).toBeVisible();

    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: /CV önerileri/ })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Sayfa yüklenme süresini iyileştirmek için performans çalışmaları yaptım.").first()).toBeVisible();

    await page.keyboard.press("End");
    await expect(page.getByRole("tab", { name: /Mülakat/ })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByTestId("interview-questions").locator("details")).toHaveCount(10);
    await page.getByRole("button", { name: "Tümünü aç" }).click();
    await expect(page.getByTestId("interview-questions").locator("details[open]")).toHaveCount(10);

    await page.getByRole("tab", { name: /Ön yazı/ }).click();
    await expect(page.getByTestId("letter-text")).toHaveValue(/^Sayın İşe Alım Ekibi,\n\n.+Elif Kaya$/s);

    expect(external).toEqual([]);
  });

  test("the same engine analyses the visitor's own CV and posting", async ({ page }) => {
    const external = trackExternalRequests(page);
    await page.goto("./");
    await page.getByLabel("CV metni").fill(CUSTOM_CV);
    await page.getByTestId("cv-next").click();
    await page.getByLabel("İlan metni").fill(CUSTOM_JOB);
    await page.getByTestId("analyze").click();

    const results = page.getByTestId("results");
    await expect(results).toHaveAttribute("data-sample", "false");
    await expect(results).toContainText("Senior Data Analyst");
    await expect(results).toContainText("Fabrikam Logistics");
    await expect(results).toContainText("Jane Doe");
    await page.getByRole("tab", { name: /Beceriler/ }).click();
    const matched = page.getByRole("region", { name: /Eşleşen beceriler/ });
    for (const skill of ["SQL", "Python", "Power BI", "İstatistik"]) await expect(matched.getByText(skill, { exact: true })).toBeVisible();
    await expect(page.getByTestId("missing-skills")).toContainText("Snowflake / BigQuery");
    await page.getByRole("tab", { name: /Mülakat/ }).click();
    await expect(page.getByTestId("interview-questions").locator("details")).toHaveCount(10);
    expect(external).toEqual([]);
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

test("the semantic switch is on by default on desktop and nothing is downloaded before an analysis", async ({ page }) => {
  const external = trackExternalRequests(page);
  await page.goto("./");
  await page.getByTestId("sample-cv").click();
  await page.getByTestId("cv-next").click();
  const toggle = page.getByRole("switch", { name: "Gelişmiş anlamsal analiz" });
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await expect(page.getByText(/bir kez indirilir \(~135 MB\)/)).toBeVisible();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await page.reload();
  await page.getByTestId("sample-cv").click();
  await page.getByTestId("cv-next").click();
  await expect(page.getByRole("switch", { name: "Gelişmiş anlamsal analiz" })).toHaveAttribute("aria-checked", "false");
  expect(external).toEqual([]);
});
