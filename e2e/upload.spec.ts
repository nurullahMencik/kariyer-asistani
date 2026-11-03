import { expect, test } from "@playwright/test";

const fixture = (name: string) => new URL(`../test/fixtures/${name}`, import.meta.url).pathname;

test.describe("CV upload (text extracted in the browser)", () => {
  test("reads a DOCX file", async ({ page }) => {
    await page.goto("./");
    await page.getByTestId("cv-file").setInputFiles(fixture("sample-cv.docx"));
    await expect(page.getByText(/sample-cv\.docx okundu/)).toBeVisible();
    await expect(page.getByLabel("CV metni")).toHaveValue(/^Deniz Aksoy — Kıdemli Frontend Geliştirici/);
    await expect(page.getByLabel("CV metni")).toHaveValue(/Diller \| TypeScript, JavaScript, C#/);
  });

  test("reads a PDF file with PDF.js under the page's Content-Security-Policy", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
    await page.goto("./");
    await page.getByTestId("cv-file").setInputFiles(fixture("sample-cv.pdf"));
    await expect(page.getByText(/sample-cv\.pdf okundu/)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByLabel("CV metni")).toHaveValue(/Ege Üniversitesi — Bilgisayar Mühendisliği/);
    expect(errors).toEqual([]);
  });

  test("explains when a PDF has no text layer", async ({ page }) => {
    await page.goto("./");
    await page.getByTestId("cv-file").setInputFiles(fixture("scanned-cv.pdf"));
    await expect(page.getByText("Dosyada okunabilir metin bulunamadı.", { exact: false })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByLabel("CV metni")).toHaveValue("");
  });

  test("rejects an unsupported file type", async ({ page }) => {
    await page.goto("./");
    await page.getByTestId("cv-file").setInputFiles({ name: "cv.doc", mimeType: "application/msword", buffer: Buffer.from("legacy") });
    await expect(page.getByText("Bu dosya türü desteklenmiyor.", { exact: false })).toBeVisible();
  });
});
