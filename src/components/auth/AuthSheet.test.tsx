import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { AuthSheet } from "./AuthSheet"

function renderSheet(onSignIn = vi.fn().mockResolvedValue(undefined)) {
  const onClose = vi.fn()

  render(<AuthSheet onSignIn={onSignIn} onClose={onClose} />)

  return { onSignIn, onClose }
}

function fillCredentials(email: string, password: string) {
  fireEvent.change(screen.getByLabelText("Почта"), {
    target: { value: email },
  })
  fireEvent.change(screen.getByLabelText("Пароль"), {
    target: { value: password },
  })
}

describe("AuthSheet", () => {
  it("пустые поля дают ошибки и фокус на почте", () => {
    renderSheet()

    fireEvent.click(screen.getByRole("button", { name: "Войти" }))

    expect(screen.getByText("Введите почту")).toBeInTheDocument()
    expect(screen.getByText("Введите пароль")).toBeInTheDocument()
    expect(document.activeElement).toBe(screen.getByLabelText("Почта"))
  })

  it("опечатка в почте блокирует отправку", () => {
    const { onSignIn } = renderSheet()
    fillCredentials("bad", "123456")

    fireEvent.click(screen.getByRole("button", { name: "Войти" }))

    expect(
      screen.getByText("Проверьте адрес: похоже, в нём опечатка"),
    ).toBeInTheDocument()
    expect(onSignIn).not.toHaveBeenCalled()
  })

  it("короткий пароль блокирует отправку", () => {
    const { onSignIn } = renderSheet()
    fillCredentials("anna@mail.ru", "123")

    fireEvent.click(screen.getByRole("button", { name: "Войти" }))

    expect(
      screen.getByText("Пароль должен быть не короче 6 символов"),
    ).toBeInTheDocument()
    expect(onSignIn).not.toHaveBeenCalled()
  })

  it("отправляет нормализованную почту и пароль", async () => {
    const { onSignIn } = renderSheet()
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
    renderSheet(onSignIn)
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

  it("закрывается по клику на оверлей", () => {
    const { onClose } = renderSheet()

    fireEvent.click(screen.getByRole("dialog"))

    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
