import { expect, test, type Page } from "@playwright/test";

// README screenshots from the production build (demo mode, no API calls):
//   npm run build && npm run screenshots
const DIR = "docs/screenshots";

async function openDemo(page: Page) {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("./");
  await page.evaluate(() => document.fonts.ready);
  await page.getByTestId("try-demo").click();
  await expect(page.getByTestId("results")).toBeVisible();
}

async function showTab(page: Page, name: RegExp) {
  await page.getByRole("tab", { name }).click();
  // Let the tab underline transition finish and park the pointer away from hover styles.
  await page.mouse.move(0, 0);
  await page.waitForTimeout(400);
}

test.describe("desktop", () => {
  test.use({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });

  test("results screens", async ({ page }) => {
    await openDemo(page);
    await page.waitForTimeout(600);
    await page.mouse.move(0, 0);
    await page.locator("body").evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.screenshot({ path: `${DIR}/01-hero.png` });

    await showTab(page, /Beceriler/);
    await page.screenshot({ path: `${DIR}/02-missing-skills.png` });

    await showTab(page, /Ön yazı/);
    await page.screenshot({ path: `${DIR}/03-cover-letter.png` });

    await showTab(page, /Mülakat/);
    await page.locator("details").nth(1).locator("summary").click();
    await page.mouse.move(0, 0);
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${DIR}/04-interview.png` });
  });
});

test.describe("mobile", () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });

  test("results on a phone", async ({ page }) => {
    await openDemo(page);
    await page.waitForTimeout(600);
    await page.locator("body").evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    // Start at the score card.
    await page.getByTestId("score-card").evaluate((node) => window.scrollBy(0, node.getBoundingClientRect().top - 190));
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${DIR}/05-mobile.png` });
  });
});
