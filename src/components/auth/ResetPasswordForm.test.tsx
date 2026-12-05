import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { ResetPasswordForm } from "./ResetPasswordForm"

function renderForm(
  onRequest = vi.fn().mockResolvedValue(undefined),
) {
  const onSwitchToSignIn = vi.fn()

  render(
    <ResetPasswordForm
      onRequest={onRequest}
      onSwitchToSignIn={onSwitchToSignIn}
    />,
  )

  return { onRequest, onSwitchToSignIn }
}

describe("ResetPasswordForm", () => {
  it("пустая почта даёт ошибку и фокус на поле", () => {
    renderForm()

    fireEvent.click(screen.getByRole("button", { name: "Отправить ссылку" }))

    expect(screen.getByText("Введите почту")).toBeInTheDocument()
    expect(document.activeElement).toBe(screen.getByLabelText("Почта"))
  })

  it("опечатка в почте блокирует отправку", () => {
    const { onRequest } = renderForm()
    fireEvent.change(screen.getByLabelText("Почта"), {
      target: { value: "bad" },
    })

    fireEvent.click(screen.getByRole("button", { name: "Отправить ссылку" }))

    expect(
      screen.getByText("Проверьте адрес: похоже, в нём опечатка"),
    ).toBeInTheDocument()
    expect(onRequest).not.toHaveBeenCalled()
  })

  it("отправляет нормализованную почту", async () => {
    const { onRequest } = renderForm()
    fireEvent.change(screen.getByLabelText("Почта"), {
      target: { value: " Test@Mail.RU " },
    })

    fireEvent.click(screen.getByRole("button", { name: "Отправить ссылку" }))

    await waitFor(() =>
      expect(onRequest).toHaveBeenCalledWith("test@mail.ru"),
    )
  })

  it("показывает серверную ошибку", async () => {
    const onRequest = vi
      .fn()
      .mockRejectedValue(
        new Error(
          "Слишком много попыток. Подождите немного и попробуйте снова.",
        ),
      )
    renderForm(onRequest)
    fireEvent.change(screen.getByLabelText("Почта"), {
      target: { value: "anna@mail.ru" },
    })

    fireEvent.click(screen.getByRole("button", { name: "Отправить ссылку" }))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Слишком много попыток. Подождите немного и попробуйте снова.",
    )
  })

  it("ссылка «Войти» передаёт введённую почту", () => {
    const { onSwitchToSignIn } = renderForm()
    fireEvent.change(screen.getByLabelText("Почта"), {
      target: { value: " Test@Mail.RU " },
    })

    fireEvent.click(screen.getByRole("button", { name: "Войти" }))

    expect(onSwitchToSignIn).toHaveBeenCalledWith("test@mail.ru")
  })
})
