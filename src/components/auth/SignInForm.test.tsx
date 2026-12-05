import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { AUTH_TEXT } from "../../auth/messages"
import { SignInForm } from "./SignInForm"

function renderForm(onSignIn = vi.fn().mockResolvedValue(undefined)) {
  const onSwitchToSignUp = vi.fn()
  const onEmailNotConfirmed = vi.fn()
  const onForgotPassword = vi.fn()

  render(
    <SignInForm
      onSignIn={onSignIn}
      onSwitchToSignUp={onSwitchToSignUp}
      onEmailNotConfirmed={onEmailNotConfirmed}
      onForgotPassword={onForgotPassword}
    />,
  )

  return { onSignIn, onSwitchToSignUp, onEmailNotConfirmed, onForgotPassword }
}

function fillCredentials(email: string, password: string) {
  fireEvent.change(screen.getByLabelText("Почта"), {
    target: { value: email },
  })
  fireEvent.change(screen.getByLabelText("Пароль"), {
    target: { value: password },
  })
}

describe("SignInForm", () => {
  it("пустые поля дают ошибки и фокус на почте", () => {
    renderForm()

    fireEvent.click(screen.getByRole("button", { name: "Войти" }))

    expect(screen.getByText("Введите почту")).toBeInTheDocument()
    expect(screen.getByText("Введите пароль")).toBeInTheDocument()
    expect(document.activeElement).toBe(screen.getByLabelText("Почта"))
  })

  it("опечатка в почте блокирует отправку", () => {
    const { onSignIn } = renderForm()
    fillCredentials("bad", "123456")

    fireEvent.click(screen.getByRole("button", { name: "Войти" }))

    expect(
      screen.getByText("Проверьте адрес: похоже, в нём опечатка"),
    ).toBeInTheDocument()
    expect(onSignIn).not.toHaveBeenCalled()
  })

  it("короткий пароль блокирует отправку", () => {
    const { onSignIn } = renderForm()
    fillCredentials("anna@mail.ru", "123")

    fireEvent.click(screen.getByRole("button", { name: "Войти" }))

    expect(
      screen.getByText("Пароль должен быть не короче 6 символов"),
    ).toBeInTheDocument()
    expect(onSignIn).not.toHaveBeenCalled()
  })

  it("отправляет нормализованную почту и пароль", async () => {
    const { onSignIn } = renderForm()
    fillCredentials(" Test@Mail.RU ", "secret1")

    fireEvent.click(screen.getByRole("button", { name: "Войти" }))

    await waitFor(() =>
      expect(onSignIn).toHaveBeenCalledWith("test@mail.ru", "secret1"),
    )
  })

  it("показывает серверную ошибку, возвращает поля и фокус на пароль", async () => {
    const onSignIn = vi
      .fn()
      .mockRejectedValue(
        new Error(
          "Неверная почта или пароль. Проверьте раскладку и попробуйте снова.",
        ),
      )
    renderForm(onSignIn)
    fillCredentials("anna@mail.ru", "wrong1")

    fireEvent.click(screen.getByRole("button", { name: "Войти" }))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Неверная почта или пароль. Проверьте раскладку и попробуйте снова.",
    )
    await waitFor(() => expect(screen.getByLabelText("Пароль")).toBeEnabled())
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByLabelText("Пароль")),
    )
  })

  it("неподтверждённая почта передаётся наверх без ошибки в форме", async () => {
    const onSignIn = vi
      .fn()
      .mockRejectedValue(new Error(AUTH_TEXT.emailNotConfirmed))
    const { onEmailNotConfirmed } = renderForm(onSignIn)
    fillCredentials("anna@mail.ru", "secret1")

    fireEvent.click(screen.getByRole("button", { name: "Войти" }))

    await waitFor(() =>
      expect(onEmailNotConfirmed).toHaveBeenCalledWith("anna@mail.ru"),
    )
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  it("ссылка на регистрацию передаёт введённую почту", () => {
    const { onSwitchToSignUp } = renderForm()
    fireEvent.change(screen.getByLabelText("Почта"), {
      target: { value: " Test@Mail.RU " },
    })

    fireEvent.click(
      screen.getByRole("button", {
        name: "Зарегистрироваться",
      }),
    )

    expect(onSwitchToSignUp).toHaveBeenCalledWith("test@mail.ru")
  })

  it("ссылка «Забыли пароль?» передаёт введённую почту", () => {
    const { onForgotPassword } = renderForm()
    fireEvent.change(screen.getByLabelText("Почта"), {
      target: { value: " Test@Mail.RU " },
    })

    fireEvent.click(screen.getByRole("button", { name: "Забыли пароль?" }))

    expect(onForgotPassword).toHaveBeenCalledWith("test@mail.ru")
  })
})
