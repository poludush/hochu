import { describe, expect, it } from "vitest"
import { authErrorMessage } from "./messages"

function errorWith(
  message: string,
  extra: { status?: number; code?: string } = {},
): Error {
  return Object.assign(new Error(message), extra)
}

describe("authErrorMessage", () => {
  it("неверная пара почта/пароль", () => {
    expect(
      authErrorMessage(
        errorWith("Invalid login credentials", { code: "invalid_credentials" }),
      ),
    ).toBe("Неверная почта или пароль. Проверьте раскладку и попробуйте снова.")
  })

  it("неподтверждённая почта", () => {
    expect(
      authErrorMessage(
        errorWith("Email not confirmed", { code: "email_not_confirmed" }),
      ),
    ).toBe("Почта не подтверждена. Перейдите по ссылке из письма или запросите новое.")
  })

  it("лимит попыток по статусу 429", () => {
    expect(authErrorMessage(errorWith("Too many requests", { status: 429 }))).toBe(
      "Слишком много попыток. Подождите немного и попробуйте снова.",
    )
  })

  it("лимит отправки писем по коду", () => {
    expect(
      authErrorMessage(
        errorWith("Email rate limit exceeded", {
          code: "over_email_send_rate_limit",
        }),
      ),
    ).toBe("Слишком много попыток. Подождите немного и попробуйте снова.")
  })

  it("нет сети", () => {
    expect(authErrorMessage(errorWith("Failed to fetch"))).toBe(
      "Нет связи с сервером. Проверьте подключение и попробуйте снова.",
    )
  })

  it("слабый пароль", () => {
    expect(
      authErrorMessage(
        errorWith("Password should be at least 6 characters"),
      ),
    ).toBe("Пароль должен быть не короче 6 символов.")
  })

  it("некорректный адрес почты", () => {
    expect(authErrorMessage(errorWith("Email address is invalid"))).toBe(
      "Проверьте адрес: похоже, в нём опечатка",
    )
  })

  it("неизвестная ошибка даёт общий текст", () => {
    expect(authErrorMessage(errorWith("Something strange"))).toBe(
      "Не удалось выполнить запрос. Попробуйте снова.",
    )
  })
})
