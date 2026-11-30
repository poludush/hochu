import { act, fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { AuthSheet } from "./AuthSheet"

function fillCredentials(email: string, password: string) {
  fireEvent.change(screen.getByLabelText("Почта"), {
    target: { value: email },
  })
  fireEvent.change(screen.getByLabelText("Пароль"), {
    target: { value: password },
  })
}

describe("AuthSheet: фокус и блокировка", () => {
  it("при открытии фокус на поле почты", () => {
    render(<AuthSheet onSignIn={vi.fn()} onClose={vi.fn()} />)

    expect(document.activeElement).toBe(screen.getByLabelText("Почта"))
  })

  it("во время запроса поля и кнопка заблокированы, после ответа — снова активны", async () => {
    let resolveRequest: () => void = () => {}
    const onSignIn = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveRequest = resolve
        }),
    )

    render(<AuthSheet onSignIn={onSignIn} onClose={vi.fn()} />)
    fillCredentials("anna@mail.ru", "secret1")

    fireEvent.click(screen.getByRole("button", { name: "Войти" }))

    expect(screen.getByRole("button", { name: "Входим…" })).toBeDisabled()
    expect(screen.getByLabelText("Почта")).toBeDisabled()
    expect(screen.getByLabelText("Пароль")).toBeDisabled()

    await act(async () => {
      resolveRequest()
    })

    expect(screen.getByRole("button", { name: "Войти" })).toBeEnabled()
    expect(screen.getByLabelText("Почта")).toBeEnabled()
    expect(screen.getByLabelText("Пароль")).toBeEnabled()
  })
})
