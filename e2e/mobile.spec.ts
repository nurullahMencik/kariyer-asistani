import { expect, test } from "@playwright/test";
import { trackExternalRequests } from "./helpers";

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });

test("works on a phone without horizontal scrolling; the semantic model is off by default", async ({ page }) => {
  const external = trackExternalRequests(page);
  await page.goto("./");
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(await overflow()).toBeLessThanOrEqual(0);

  await page.getByTestId("try-demo").tap();
  await expect(page.getByTestId("results")).toBeVisible();
  await expect(page.getByTestId("result-mode")).toHaveAttribute("data-mode", "lexical");
  await expect(page.getByRole("img", { name: /^Uyum skoru \d+\/100/ }).last()).toBeInViewport();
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

  // On a phone the semantic model stays off unless the visitor turns it on.
  await page.getByTestId("step-job").tap();
  await expect(page.getByRole("switch", { name: "Gelişmiş anlamsal analiz" })).toHaveAttribute("aria-checked", "false");
  expect(await overflow()).toBeLessThanOrEqual(0);
  expect(external).toEqual([]);
});
