import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });

test("works on a phone without horizontal scrolling", async ({ page }) => {
  await page.goto("./");
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(await overflow()).toBeLessThanOrEqual(0);

  await page.getByTestId("try-demo").tap();
  await expect(page.getByTestId("results")).toBeVisible();
  await expect(page.getByRole("img", { name: "Uyum skoru 77/100: Güçlü uyum" })).toBeInViewport();
  expect(await overflow()).toBeLessThanOrEqual(0);

  // The tab strip scrolls inside itself; the last tab is reachable.
  const interview = page.getByRole("tab", { name: /Mülakat/ });
  await interview.scrollIntoViewIfNeeded();
  await interview.tap();
  await expect(page.getByTestId("interview-questions").locator("details")).toHaveCount(10);
  expect(await overflow()).toBeLessThanOrEqual(0);

  await page.getByRole("tab", { name: /Ön yazı/ }).tap();
  await expect(page.getByTestId("letter-text")).toBeVisible();
  expect(await overflow()).toBeLessThanOrEqual(0);

  // Header controls stay usable at this width.
  await page.getByTestId("key-button").tap();
  const dialog = page.getByTestId("key-dialog");
  await expect(dialog).toBeVisible();
  const box = await dialog.boundingBox();
  expect(box!.width).toBeLessThanOrEqual(390);
  await dialog.getByRole("button", { name: "Kapat" }).tap();
  await expect(dialog).toBeHidden();
});
