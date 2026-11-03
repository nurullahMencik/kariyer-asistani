import { defineConfig, devices } from "@playwright/test";

const PORT = 5308;
export const BASE_URL = `http://localhost:${PORT}/kariyer-asistani/`;

/**
 * E2E tests run against the production static export (`npm run build` first), served
 * under the GitHub Pages base path. They use the keyword (lexical) mode, so the semantic
 * model is never downloaded, and they check that no request leaves the page.
 */
export default defineConfig({
  testDir: "./e2e",
  testIgnore: /screenshots\.spec\.ts/,
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 4,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: BASE_URL,
    locale: "tr-TR",
    timezoneId: "Europe/Istanbul",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: {
    command: "node scripts/serve-out.mjs",
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
