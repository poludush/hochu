import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { SignUpForm } from "./SignUpForm"

function fill(
  email: string,
  password: string,
  repeat: string,
  name = "",
) {
  if (name.length > 0) {
    fireEvent.change(screen.getByLabelText("Имя"), {
      target: { value: name },
    })
  }
  fireEvent.change(screen.getByLabelText("Почта"), {
    target: { value: email },
  })
  fireEvent.change(screen.getByLabelText("Пароль"), {
    target: { value: password },
  })
  fireEvent.change(screen.getByLabelText("Повторите пароль"), {
    target: { value: repeat },
  })
}

function renderForm(onSignUp = vi.fn().mockResolvedValue(undefined)) {
  render(
    <SignUpForm onSignUp={onSignUp} onSwitchToSignIn={vi.fn()} />,
  )

  return { onSignUp }
}

describe("SignUpForm", () => {
  it("пустые поля дают ошибки и фокус на почте", () => {
    renderForm()

    fireEvent.click(screen.getByRole("button", { name: "Зарегистрироваться" }))

    expect(screen.getByText("Введите почту")).toBeInTheDocument()
    expect(screen.getByText("Введите пароль")).toBeInTheDocument()
    expect(
      screen.getByText("Повторите пароль", { selector: "p" }),
    ).toBeInTheDocument()
    expect(document.activeElement).toBe(screen.getByLabelText("Почта"))
  })

  it("короткий пароль блокирует отправку", () => {
    const { onSignUp } = renderForm()
    fill("anna@mail.ru", "123", "123")

    fireEvent.click(screen.getByRole("button", { name: "Зарегистрироваться" }))

    expect(
      screen.getByText("Пароль должен быть не короче 6 символов"),
    ).toBeInTheDocument()
    expect(onSignUp).not.toHaveBeenCalled()
  })

  it("несовпадение паролей блокирует отправку", () => {
    const { onSignUp } = renderForm()
    fill("anna@mail.ru", "secret1", "secret2")

    fireEvent.click(screen.getByRole("button", { name: "Зарегистрироваться" }))

    expect(screen.getByText("Пароли не совпадают")).toBeInTheDocument()
    expect(onSignUp).not.toHaveBeenCalled()
  })

  it("несовпадение показывается при уходе из поля «Повторите пароль»", () => {
    renderForm()
    fill("anna@mail.ru", "secret1", "secret2")

    fireEvent.blur(screen.getByLabelText("Повторите пароль"))

    expect(screen.getByText("Пароли не совпадают")).toBeInTheDocument()
    expect(screen.getByLabelText("Повторите пароль")).toHaveAttribute(
      "aria-invalid",
      "true",
    )
  })

  it("ошибка повтора исчезает, когда пароли совпали", () => {
    renderForm()
    fill("anna@mail.ru", "secret1", "secret2")

    fireEvent.click(screen.getByRole("button", { name: "Зарегистрироваться" }))
    expect(screen.getByText("Пароли не совпадают")).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText("Пароль"), {
      target: { value: "secret2" },
    })

    expect(screen.queryByText("Пароли не совпадают")).not.toBeInTheDocument()
    expect(screen.getByLabelText("Повторите пароль")).toHaveAttribute(
      "aria-invalid",
      "false",
    )
  })

  it("отправляет нормализованную почту и пароль", async () => {
    const { onSignUp } = renderForm()
    fill(" Test@Mail.RU ", "secret1", "secret1")

    fireEvent.click(screen.getByRole("button", { name: "Зарегистрироваться" }))

    await waitFor(() =>
      expect(onSignUp).toHaveBeenCalledWith("test@mail.ru", "secret1", ""),
    )
  })

  it("передаёт имя, если оно заполнено", async () => {
    const { onSignUp } = renderForm()
    fill("anna@mail.ru", "secret1", "secret1", "  Аня  ")

    fireEvent.click(screen.getByRole("button", { name: "Зарегистрироваться" }))

    await waitFor(() =>
      expect(onSignUp).toHaveBeenCalledWith("anna@mail.ru", "secret1", "Аня"),
    )
  })

  it("поле имени необязательное, с подсказкой и лимитом 40 символов", () => {
    renderForm()

    const input = screen.getByLabelText("Имя")

    expect(input).not.toBeRequired()
    expect(input).toHaveAttribute("maxlength", "40")
    expect(input).not.toHaveAttribute("placeholder")
    expect(
      screen.getByText("Необязательно — для профиля"),
    ).toBeInTheDocument()
  })

  it("при переходе ко входу передаёт введённую почту", () => {
    const onSwitchToSignIn = vi.fn()
    render(
      <SignUpForm onSignUp={vi.fn()} onSwitchToSignIn={onSwitchToSignIn} />,
    )
    fill(" Test@Mail.RU ", "secret1", "secret1")

    fireEvent.click(
      screen.getByRole("button", { name: "Войти" }),
    )

    expect(onSwitchToSignIn).toHaveBeenCalledWith("test@mail.ru")
  })

  it("показывает серверную ошибку и возвращает поля", async () => {
    const onSignUp = vi
      .fn()
      .mockRejectedValue(new Error("Регистрация сейчас недоступна."))
    renderForm(onSignUp)
    fill("anna@mail.ru", "secret1", "secret1")

    fireEvent.click(screen.getByRole("button", { name: "Зарегистрироваться" }))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Регистрация сейчас недоступна.",
    )
    await waitFor(() =>
      expect(screen.getByLabelText("Почта")).toBeEnabled(),
    )
  })
})
