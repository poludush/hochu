import { defineConfig, devices } from "@playwright/test"
import { getSmokeCredentials, loadLocalEnv } from "./e2e/env"

loadLocalEnv()

if (process.env.CI && getSmokeCredentials() === null) {
  throw new Error(
    "В CI задайте SMOKE_TEST_EMAIL и SMOKE_TEST_PASSWORD: smoke не должен молча пропускаться.",
  )
}

const configuredBaseURL =
  process.env.SMOKE_BASE_URL?.trim() || "https://poludush.github.io/hochu/"

// page_url из deploy-pages может прийти без завершающего слэша.
// Без него page.goto("./") уйдёт на корень github.io вместо /hochu/.
const baseURL = configuredBaseURL.endsWith("/")
  ? configuredBaseURL
  : `${configuredBaseURL}/`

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
    // В CI trace не сохраняем: он записывает значения полей, включая пароль,
    // а артефакты публичного репозитория доступны читателям.
    trace: process.env.CI ? "off" : "retain-on-failure",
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
