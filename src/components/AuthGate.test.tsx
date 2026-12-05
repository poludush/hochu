import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { AUTH_TEXT } from "../auth/messages"
import { AuthGate } from "./AuthGate"

function renderGate(
  overrides: Partial<Parameters<typeof AuthGate>[0]> = {},
) {
  const onSignIn = vi.fn().mockResolvedValue(undefined)
  const onSignUp = vi.fn().mockResolvedValue("check-email" as const)
  const onResend = vi.fn().mockResolvedValue(undefined)
  const onRequestPasswordReset = vi.fn().mockResolvedValue(undefined)
  const onUpdatePassword = vi.fn().mockResolvedValue(undefined)
  const onFinishRecovery = vi.fn()

  render(
    <AuthGate
      onSignIn={onSignIn}
      onSignUp={onSignUp}
      onResend={onResend}
      onRequestPasswordReset={onRequestPasswordReset}
      onUpdatePassword={onUpdatePassword}
      onFinishRecovery={onFinishRecovery}
      {...overrides}
    />,
  )

  return {
    onSignIn,
    onSignUp,
    onResend,
    onRequestPasswordReset,
    onUpdatePassword,
    onFinishRecovery,
  }
}

function fillSignUp(email = "anna@mail.ru") {
  fireEvent.change(screen.getByLabelText("Почта"), {
    target: { value: email },
  })
  fireEvent.change(screen.getByLabelText("Пароль"), {
    target: { value: "secret1" },
  })
  fireEvent.change(screen.getByLabelText("Повторите пароль"), {
    target: { value: "secret1" },
  })
}

describe("AuthGate", () => {
  it("начинает со входа без диалога", () => {
    renderGate()

    expect(
      screen.getByRole("heading", { name: "Войдите в аккаунт" }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText("Почта")).toBeInTheDocument()
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("переключается на регистрацию, сохраняет почту и ставит фокус на имя", () => {
    renderGate()

    fireEvent.change(screen.getByLabelText("Почта"), {
      target: { value: " Test@Mail.RU " },
    })
    fireEvent.click(
      screen.getByRole("button", {
        name: "Зарегистрироваться",
      }),
    )

    expect(
      screen.getByRole("heading", { name: "Регистрация" }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText("Почта")).toHaveValue("test@mail.ru")
    expect(screen.getByLabelText("Имя")).toHaveFocus()
  })

  it("возвращает почту при переходе обратно ко входу", () => {
    renderGate()

    fireEvent.click(
      screen.getByRole("button", {
        name: "Зарегистрироваться",
      }),
    )
    fireEvent.change(screen.getByLabelText("Почта"), {
      target: { value: "anna@mail.ru" },
    })
    fireEvent.click(
      screen.getByRole("button", { name: "Войти" }),
    )

    expect(
      screen.getByRole("heading", { name: "Войдите в аккаунт" }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText("Почта")).toHaveValue("anna@mail.ru")
  })

  it("после регистрации показывает проверку почты с кулдауном", async () => {
    const { onSignUp } = renderGate()

    fireEvent.click(
      screen.getByRole("button", {
        name: "Зарегистрироваться",
      }),
    )
    fillSignUp()
    fireEvent.click(screen.getByRole("button", { name: "Зарегистрироваться" }))

    const heading = await screen.findByRole("heading", {
      name: "Проверьте почту",
    })

    expect(heading).toBeInTheDocument()
    expect(heading).toHaveFocus()
    expect(onSignUp).toHaveBeenCalledWith("anna@mail.ru", "secret1", "")
    expect(screen.getByText("anna@mail.ru")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: /^Повторить через \d+ с$/ }),
    ).toBeDisabled()
  })

  it("с экрана проверки можно изменить почту и вернуться ко входу", async () => {
    renderGate()

    fireEvent.click(
      screen.getByRole("button", {
        name: "Зарегистрироваться",
      }),
    )
    fillSignUp()
    fireEvent.click(screen.getByRole("button", { name: "Зарегистрироваться" }))
    await screen.findByRole("heading", { name: "Проверьте почту" })

    fireEvent.click(screen.getByRole("button", { name: "Изменить почту" }))

    expect(
      screen.getByRole("heading", { name: "Регистрация" }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText("Почта")).toHaveValue("anna@mail.ru")

    fireEvent.click(screen.getByRole("button", { name: "Войти" }))

    expect(
      screen.getByRole("heading", { name: "Войдите в аккаунт" }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText("Почта")).toHaveValue("anna@mail.ru")
  })

  it("вход до подтверждения открывает проверку почты без кулдауна", async () => {
    renderGate({
      onSignIn: vi.fn().mockRejectedValue(new Error(AUTH_TEXT.emailNotConfirmed)),
    })

    fireEvent.change(screen.getByLabelText("Почта"), {
      target: { value: "anna@mail.ru" },
    })
    fireEvent.change(screen.getByLabelText("Пароль"), {
      target: { value: "secret1" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Войти" }))

    expect(
      await screen.findByRole("heading", { name: "Проверьте почту" }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Отправить ещё раз" }),
    ).toBeEnabled()
  })

  it("показывает и закрывает ошибку ссылки из письма", () => {
    const onDismissLinkError = vi.fn()
    renderGate({
      linkError: "Ссылка устарела или уже использована.",
      onDismissLinkError,
    })

    expect(screen.getByRole("status")).toHaveTextContent(
      "Ссылка устарела или уже использована.",
    )

    fireEvent.click(screen.getByRole("button", { name: "Понятно" }))

    expect(onDismissLinkError).toHaveBeenCalledTimes(1)
  })

  it("«Забыли пароль?» сохраняет почту и отправляет письмо", async () => {
    const { onRequestPasswordReset } = renderGate()

    fireEvent.change(screen.getByLabelText("Почта"), {
      target: { value: " Test@Mail.RU " },
    })
    fireEvent.click(screen.getByRole("button", { name: "Забыли пароль?" }))

    expect(
      screen.getByRole("heading", { name: "Восстановление пароля" }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText("Почта")).toHaveValue("test@mail.ru")

    fireEvent.click(screen.getByRole("button", { name: "Отправить ссылку" }))

    await waitFor(() =>
      expect(onRequestPasswordReset).toHaveBeenCalledWith("test@mail.ru"),
    )
    expect(
      await screen.findByRole("heading", { name: "Проверьте почту" }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Мы отправили ссылку для восстановления пароля/),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: /^Повторить через \d+ с$/ }),
    ).toBeDisabled()
  })

  it("ошибка запроса восстановления остаётся в форме", async () => {
    const onRequestPasswordReset = vi
      .fn()
      .mockRejectedValue(
        new Error(
          "Нет связи с сервером. Проверьте подключение и попробуйте снова.",
        ),
      )
    renderGate({ onRequestPasswordReset })

    fireEvent.click(screen.getByRole("button", { name: "Забыли пароль?" }))
    fireEvent.change(screen.getByLabelText("Почта"), {
      target: { value: "anna@mail.ru" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Отправить ссылку" }))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Нет связи с сервером. Проверьте подключение и попробуйте снова.",
    )
    expect(
      screen.getByRole("heading", { name: "Восстановление пароля" }),
    ).toBeInTheDocument()
  })

  it("в режиме восстановления показывает форму нового пароля", () => {
    renderGate({ recovery: true, recoveryEmail: "anna@mail.ru" })

    expect(
      screen.getByRole("heading", { name: "Новый пароль" }),
    ).toBeInTheDocument()
    expect(screen.getByText("anna@mail.ru")).toBeInTheDocument()
    expect(screen.getByLabelText("Новый пароль", { selector: "input" })).toHaveFocus()
  })

  it("сохраняет новый пароль и показывает успех", async () => {
    const { onUpdatePassword, onFinishRecovery } = renderGate({
      recovery: true,
      recoveryEmail: "anna@mail.ru",
    })

    fireEvent.change(screen.getByLabelText("Новый пароль", { selector: "input" }), {
      target: { value: "secret2" },
    })
    fireEvent.change(screen.getByLabelText("Повторите пароль"), {
      target: { value: "secret2" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Сохранить пароль" }))

    await waitFor(() =>
      expect(onUpdatePassword).toHaveBeenCalledWith("secret2"),
    )
    expect(
      await screen.findByRole("heading", { name: "Пароль обновлён" }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Пароль обновлён" }),
    ).toHaveFocus()

    fireEvent.click(screen.getByRole("button", { name: "Продолжить" }))

    expect(onFinishRecovery).toHaveBeenCalledTimes(1)
  })

  it("ошибка сохранения пароля остаётся на экране восстановления", async () => {
    const onUpdatePassword = vi
      .fn()
      .mockRejectedValue(
        new Error(
          "Ссылка для восстановления устарела. Запросите новую и попробуйте снова.",
        ),
      )
    renderGate({ recovery: true, onUpdatePassword })

    fireEvent.change(screen.getByLabelText("Новый пароль", { selector: "input" }), {
      target: { value: "secret2" },
    })
    fireEvent.change(screen.getByLabelText("Повторите пароль"), {
      target: { value: "secret2" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Сохранить пароль" }))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Ссылка для восстановления устарела. Запросите новую и попробуйте снова.",
    )
    expect(
      screen.getByRole("heading", { name: "Новый пароль" }),
    ).toBeInTheDocument()
  })
})
