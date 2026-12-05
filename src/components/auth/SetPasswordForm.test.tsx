import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { SetPasswordForm } from "./SetPasswordForm"

function renderForm(onSubmit = vi.fn().mockResolvedValue(undefined)) {
  render(<SetPasswordForm onSubmit={onSubmit} />)

  return { onSubmit }
}

function fill(password: string, repeat: string) {
  fireEvent.change(screen.getByLabelText("Новый пароль"), {
    target: { value: password },
  })
  fireEvent.change(screen.getByLabelText("Повторите пароль"), {
    target: { value: repeat },
  })
}

describe("SetPasswordForm", () => {
  it("пустые поля дают ошибки и фокус на новом пароле", () => {
    renderForm()

    fireEvent.click(screen.getByRole("button", { name: "Сохранить пароль" }))

    expect(screen.getByText("Введите пароль")).toBeInTheDocument()
    expect(
      screen.getByText("Повторите пароль", { selector: "p" }),
    ).toBeInTheDocument()
    expect(document.activeElement).toBe(screen.getByLabelText("Новый пароль"))
  })

  it("короткий пароль блокирует отправку", () => {
    const { onSubmit } = renderForm()
    fill("123", "123")

    fireEvent.click(screen.getByRole("button", { name: "Сохранить пароль" }))

    expect(
      screen.getByText("Пароль должен быть не короче 6 символов"),
    ).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it("несовпадение паролей блокирует отправку", () => {
    const { onSubmit } = renderForm()
    fill("secret1", "secret2")

    fireEvent.click(screen.getByRole("button", { name: "Сохранить пароль" }))

    expect(screen.getByText("Пароли не совпадают")).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it("несовпадение показывается при уходе из поля повтора", () => {
    renderForm()
    fill("secret1", "secret2")

    fireEvent.blur(screen.getByLabelText("Повторите пароль"))

    expect(screen.getByText("Пароли не совпадают")).toBeInTheDocument()
    expect(screen.getByLabelText("Повторите пароль")).toHaveAttribute(
      "aria-invalid",
      "true",
    )
  })

  it("ошибка повтора исчезает, когда пароли совпали", () => {
    renderForm()
    fill("secret1", "secret2")

    fireEvent.click(screen.getByRole("button", { name: "Сохранить пароль" }))
    expect(screen.getByText("Пароли не совпадают")).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText("Новый пароль"), {
      target: { value: "secret2" },
    })

    expect(screen.queryByText("Пароли не совпадают")).not.toBeInTheDocument()
    expect(screen.getByLabelText("Повторите пароль")).toHaveAttribute(
      "aria-invalid",
      "false",
    )
  })

  it("отправляет новый пароль", async () => {
    const { onSubmit } = renderForm()
    fill("secret2", "secret2")

    fireEvent.click(screen.getByRole("button", { name: "Сохранить пароль" }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith("secret2"))
  })

  it("показывает серверную ошибку и остаётся на форме", async () => {
    const onSubmit = vi
      .fn()
      .mockRejectedValue(
        new Error(
          "Ссылка для восстановления устарела. Запросите новую и попробуйте снова.",
        ),
      )
    renderForm(onSubmit)
    fill("secret2", "secret2")

    fireEvent.click(screen.getByRole("button", { name: "Сохранить пароль" }))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Ссылка для восстановления устарела. Запросите новую и попробуйте снова.",
    )
  })
})
