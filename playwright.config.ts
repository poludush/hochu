import { defineConfig, devices } from "@playwright/test"
import { getSmokeCredentials, loadLocalEnv } from "./e2e/env"

loadLocalEnv()

if (process.env.CI && getSmokeCredentials() === null) {
  throw new Error(
    "В CI задайте SMOKE_TEST_EMAIL и SMOKE_TEST_PASSWORD: smoke не должен молча пропускаться.",
  )
}

const baseURL =
  process.env.SMOKE_BASE_URL?.trim() || "https://poludush.github.io/hochu/"

export default defineConfig({
  testDir: "./e2e",
  // Один аккаунт и один набор данных: параллельные тесты мешали бы друг другу.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "playwright-report" }],
  ],
  use: {
    baseURL,
    locale: "ru-RU",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
})
