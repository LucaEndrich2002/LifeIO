import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [
    ["list"],
    ["html", { open: "never" }],
    // Failures become annotations, readable without signing in to GitHub.
    ...(process.env.CI ? [["github"] as const] : []),
  ],
  use: {
    baseURL: "http://127.0.0.1:3100",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"] } },
    {
      name: "mobile-chromium",
      use: { ...devices["Pixel 7"], viewport: { width: 375, height: 812 } },
    },
    // The axe results do not depend on the engine.
    {
      name: "desktop-firefox",
      testIgnore: /accessibility/,
      use: { ...devices["Desktop Firefox"] },
    },
    {
      name: "iphone-webkit",
      testIgnore: /accessibility/,
      use: { ...devices["iPhone 13 Mini"] },
    },
  ],
  webServer: {
    command: "pnpm start --port 3100",
    url: "http://127.0.0.1:3100",
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
