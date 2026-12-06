import { expect, test, type Page } from "@playwright/test"
import {
  getSmokeCredentials,
  type SmokeCredentials,
} from "./env"

const credentials = getSmokeCredentials()
const missingCredentialsReason =
  "Задайте SMOKE_TEST_EMAIL и SMOKE_TEST_PASSWORD в .env.local или в окружении."

function requireCredentials(): SmokeCredentials {
  if (credentials === null) {
    throw new Error(missingCredentialsReason)
  }

  return credentials
}

async function signIn(page: Page): Promise<void> {
  const { email, password } = requireCredentials()

  await test.step("войти по почте и паролю", async () => {
    await page.goto("./")
    await expect(
      page.getByRole("heading", { name: "Войдите в аккаунт" }),
    ).toBeVisible()

    await page.getByLabel("Почта").fill(email)
    await page.getByLabel("Пароль", { exact: true }).fill(password)
    await page.getByRole("button", { name: "Войти", exact: true }).click()

    await expect(
      page.getByRole("button", { name: /^Профиль:/ }),
    ).toBeVisible({ timeout: 20_000 })
  })
}

test.describe("smoke: публичный сайт", () => {
  test("страница открывается и показывает экран входа", async ({ page }) => {
    await test.step("открыть публичный адрес", async () => {
      const response = await page.goto("./")

      expect(response?.ok()).toBeTruthy()
    })

    await test.step("проверить экран входа", async () => {
      await expect(
        page.getByRole("heading", { name: "Хочу попробовать" }),
      ).toBeVisible()
      await expect(
        page.getByRole("heading", { name: "Войдите в аккаунт" }),
      ).toBeVisible()
      await expect(
        page.getByRole("button", { name: "Войти", exact: true }),
      ).toBeVisible()
      await expect(
        page.getByRole("button", { name: "Добавить желание" }),
      ).toHaveCount(0)
    })

    await test.step("проверить поля и ссылки формы", async () => {
      await expect(page.getByLabel("Почта")).toBeVisible()
      await expect(page.getByLabel("Пароль", { exact: true })).toBeVisible()
      await expect(
        page.getByRole("button", { name: "Забыли пароль?" }),
      ).toBeVisible()
      await expect(
        page.getByRole("button", { name: "Зарегистрироваться" }),
      ).toBeVisible()
    })
  })

  test("переходы между входом, регистрацией и восстановлением пароля", async ({
    page,
  }) => {
    await page.goto("./")

    await expect(
      page.getByRole("heading", { name: "Войдите в аккаунт" }),
    ).toBeVisible()

    await test.step("открыть регистрацию", async () => {
      await page.getByRole("button", { name: "Зарегистрироваться" }).click()

      await expect(
        page.getByRole("heading", { name: "Регистрация" }),
      ).toBeVisible()
      await expect(page.getByLabel("Имя")).toBeVisible()
      await expect(page.getByLabel("Почта")).toBeVisible()
      await expect(page.getByLabel("Пароль", { exact: true })).toBeVisible()
      await expect(page.getByLabel("Повторите пароль")).toBeVisible()
    })

    await test.step("вернуться ко входу из регистрации", async () => {
      await page.getByRole("button", { name: "Войти", exact: true }).click()

      await expect(
        page.getByRole("heading", { name: "Войдите в аккаунт" }),
      ).toBeVisible()
    })

    await test.step("открыть восстановление пароля", async () => {
      await page.getByRole("button", { name: "Забыли пароль?" }).click()

      await expect(
        page.getByRole("heading", { name: "Восстановление пароля" }),
      ).toBeVisible()
      await expect(page.getByLabel("Почта")).toBeVisible()
      await expect(
        page.getByRole("button", { name: "Отправить ссылку" }),
      ).toBeVisible()
    })

    await test.step("вернуться ко входу из восстановления", async () => {
      await page.getByRole("button", { name: "Войти", exact: true }).click()

      await expect(
        page.getByRole("heading", { name: "Войдите в аккаунт" }),
      ).toBeVisible()
    })
  })

  test("вход по паролю открывает каталог и сохраняется после перезагрузки", async ({
    page,
  }) => {
    test.skip(credentials === null, missingCredentialsReason)

    await signIn(page)

    await test.step("проверить, что открылся каталог", async () => {
      await expect(
        page.getByRole("heading", { name: "Войдите в аккаунт" }),
      ).toHaveCount(0)
    })

    await test.step("перезагрузить страницу", async () => {
      await page.reload()

      await expect(
        page.getByRole("button", { name: /^Профиль:/ }),
      ).toBeVisible({ timeout: 20_000 })
      await expect(
        page.getByRole("heading", { name: "Войдите в аккаунт" }),
      ).toHaveCount(0)
    })

    await test.step("открыть профиль", async () => {
      await page.getByRole("button", { name: /^Профиль:/ }).click()
      await expect(
        page.getByRole("dialog").getByRole("heading", { name: "Профиль" }),
      ).toBeVisible()
    })
  })

  test("добавление сохраняется после перезагрузки и удаляется", async ({
    page,
  }) => {
    test.skip(credentials === null, missingCredentialsReason)

    await signIn(page)

    const title = `Smoke ${new Date().toISOString()}`

    try {
      await test.step("открыть форму добавления", async () => {
        const addButton = page.getByRole("button", {
          name: "Добавить желание",
        })
        await expect(addButton).toBeVisible()
        await addButton.click()

        const dialog = page.getByRole("dialog")
        await expect(
          dialog.getByRole("heading", { name: "Добавить желание" }),
        ).toBeVisible()
      })

      await test.step("заполнить и сохранить желание", async () => {
        const dialog = page.getByRole("dialog")
        await dialog.getByLabel("Название желания").fill(title)
        await dialog.getByRole("button", { name: "Еда", exact: true }).click()
        await dialog
          .getByRole("button", { name: "Добавить", exact: true })
          .click()

        await expect(
          page.getByRole("heading", { level: 2, name: title }),
        ).toBeVisible()
      })

      await test.step("перезагрузить и проверить сохранение", async () => {
        await page.reload()

        await expect(
          page.getByRole("heading", { level: 2, name: title }),
        ).toBeVisible({ timeout: 20_000 })
      })

      await test.step("удалить желание", async () => {
        await page
          .getByRole("button", { name: `Удалить «${title}»` })
          .click()
        await expect(
          page.getByRole("heading", { level: 2, name: title }),
        ).toHaveCount(0)
      })

      await test.step("перезагрузить и проверить удаление", async () => {
        await page.reload()
        await expect(
          page.getByRole("heading", { level: 2, name: title }),
        ).toHaveCount(0)
      })
    } finally {
      // Если тест упал до удаления, не оставляем мусор в аккаунте.
      try {
        const deleteButton = page.getByRole("button", {
          name: `Удалить «${title}»`,
        })

        if ((await deleteButton.count()) > 0) {
          await deleteButton.first().click()
        }
      } catch {
        // Страница уже закрыта — чистить нечего.
      }
    }
  })
})
