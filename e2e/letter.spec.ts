import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { useLexicalMode } from "./helpers";

test("cover letter: tone, length, language, variants, editing, copy and PDF download", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await useLexicalMode(page);
  await page.goto("./");
  await page.getByTestId("try-demo").click();
  await expect(page.getByTestId("results")).toBeVisible();
  await page.getByRole("tab", { name: /Ön yazı/ }).click();

  const letter = page.getByTestId("letter-text");
  await expect(letter).toHaveValue(/^Sayın İşe Alım Ekibi,/);
  const formal = await letter.inputValue();
  expect(formal).toContain("Saygılarımla,\nElif Kaya");
  expect(formal).not.toMatch(/\{|\}|undefined|null|\s{3,}/);

  await page.getByRole("radio", { name: "Samimi" }).check({ force: true });
  await expect(letter).toHaveValue(/^Merhaba Rotaport Lojistik Teknolojileri ekibi,/);
  await expect(letter).toHaveValue(/İyi çalışmalar dilerim,\nElif Kaya$/);

  const words = async () => Number((await page.getByTestId("letter-words").innerText()).match(/\d+/)![0]);
  await page.getByRole("radio", { name: "Kısa" }).check({ force: true });
  const short = await words();
  await page.getByRole("radio", { name: "Uzun" }).check({ force: true });
  expect(await words()).toBeGreaterThan(short);

  await page.getByRole("radio", { name: "English" }).check({ force: true });
  await expect(letter).toHaveValue(/^Hi Rotaport Lojistik Teknolojileri team,/);
  await page.getByRole("radio", { name: "Resmi" }).check({ force: true });
  await expect(letter).toHaveValue(/^Dear Hiring Team,/);
  await expect(letter).toHaveValue(/Kind regards,\nElif Kaya$/);

  const before = await letter.inputValue();
  await page.getByTestId("letter-variant").click();
  await expect(letter).not.toHaveValue(before);

  // Editing keeps the text; the draft can be restored.
  await letter.fill(`${before}\n\nP.S. Edited.`);
  await expect(page.getByTestId("letter-note")).toContainText("Metni düzenlediniz");
  await expect(page.getByTestId("letter-variant")).toBeDisabled();
  await page.getByRole("radio", { name: "Kısa" }).check({ force: true });
  await expect(letter).toHaveValue(/P\.S\. Edited\.$/);

  await page.getByTestId("letter-copy").click();
  await expect(page.getByTestId("letter-copy")).toContainText("Kopyalandı");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/P\.S\. Edited\.$/);

  const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("letter-pdf").click()]);
  expect(download.suggestedFilename()).toBe("cover-letter-rotaport-lojistik-teknolojileri.pdf");
  const pdf = await readFile((await download.path())!);
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  expect(pdf.byteLength).toBeGreaterThan(5_000);

  await page.getByTestId("letter-reset").click();
  await expect(letter).not.toHaveValue(/P\.S\. Edited\./);
});
