import { expect, test } from "@playwright/test";
import { useLexicalMode } from "./helpers";

test("switches the interface and the analysis between Turkish and English, and remembers the choice", async ({ page }) => {
  await useLexicalMode(page);
  await page.goto("./");
  await expect(page.locator("html")).toHaveAttribute("lang", "tr");
  await page.getByTestId("try-demo").click();
  await expect(page.getByTestId("score-band")).toHaveText(/uyum$/);

  await page.getByTestId("locale-toggle").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Match your CV to the job and strengthen your application");
  // The engine rewrites the result in the interface language.
  await expect(page.getByTestId("score-band")).toHaveText(/fit$/);
  await expect(page.getByTestId("result-duration")).toContainText("Computed on your device");
  await expect(page.getByRole("tab", { name: /Interview/ })).toBeVisible();
  await page.getByRole("tab", { name: /Skills/ }).click();
  await expect(page.getByTestId("missing-skills").getByText("High impact").first()).toBeVisible();
  await page.getByRole("tab", { name: /Cover letter/ }).click();
  await expect(page.getByTestId("letter-text")).toHaveValue(/^Dear Hiring Team,/);
  await page.getByTestId("step-cv").click();
  await expect(page.getByLabel("CV text")).toHaveValue(/^ELİF KAYA\nFull-Stack Developer/);

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Match your CV to the job and strengthen your application");

  await page.getByTestId("locale-toggle").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("CV'nizi ilana göre analiz edin, başvurunuzu güçlendirin");
  await expect(page.locator("html")).toHaveAttribute("lang", "tr");
});

test("toggles the dark theme and keeps it after a reload", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("./");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: "Koyu temaya geç" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("button", { name: "Açık temaya geç" })).toBeVisible();
});
