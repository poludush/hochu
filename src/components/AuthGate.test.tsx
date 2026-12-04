import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { AUTH_TEXT } from "../auth/messages"
import { AuthGate } from "./AuthGate"

function renderGate(
  overrides: Partial<Parameters<typeof AuthGate>[0]> = {},
) {
  const onSignIn = vi.fn().mockResolvedValue(undefined)
  const onSignUp = vi.fn().mockResolvedValue("check-email" as const)
  const onResend = vi.fn().mockResolvedValue(undefined)

  render(
    <AuthGate
      onSignIn={onSignIn}
      onSignUp={onSignUp}
      onResend={onResend}
      {...overrides}
    />,
  )

  return { onSignIn, onSignUp, onResend }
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
})
