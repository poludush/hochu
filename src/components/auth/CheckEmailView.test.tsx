import { act, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { CheckEmailView } from "./CheckEmailView"

function renderView(onResend = vi.fn().mockResolvedValue(undefined)) {
  render(
    <CheckEmailView
      email="anna@mail.ru"
      onResend={onResend}
      onChangeEmail={vi.fn()}
      onSignIn={vi.fn()}
    />,
  )

  return { onResend }
}

afterEach(() => {
  vi.useRealTimers()
})

describe("CheckEmailView", () => {
  it("показывает адрес и начинает с кулдауна", () => {
    renderView()

    expect(screen.getByText("anna@mail.ru")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Повторить через 60 с" }),
    ).toBeDisabled()
  })

  it("через минуту разрешает повторную отправку", () => {
    vi.useFakeTimers()
    renderView()

    act(() => {
      vi.advanceTimersByTime(60_000)
    })

    expect(
      screen.getByRole("button", { name: "Отправить ещё раз" }),
    ).toBeEnabled()
  })

  it("повторная отправка сбрасывает кулдаун и сообщает об успехе", async () => {
    vi.useFakeTimers()
    const { onResend } = renderView()

    act(() => {
      vi.advanceTimersByTime(60_000)
    })

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Отправить ещё раз" }))
    })

    expect(onResend).toHaveBeenCalledWith("anna@mail.ru")
    expect(screen.getByRole("status")).toHaveTextContent(
      "Письмо отправлено ещё раз.",
    )
    expect(
      screen.getByRole("button", { name: "Повторить через 60 с" }),
    ).toBeDisabled()
  })

  it("ошибка отправки показывается и не включает кулдаун заново", async () => {
    vi.useFakeTimers()
    const onResend = vi
      .fn()
      .mockRejectedValue(
        new Error("Слишком много попыток. Подождите немного и попробуйте снова."),
      )
    renderView(onResend)

    act(() => {
      vi.advanceTimersByTime(60_000)
    })

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Отправить ещё раз" }))
    })

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Слишком много попыток. Подождите немного и попробуйте снова.",
    )
    expect(
      screen.getByRole("button", { name: "Отправить ещё раз" }),
    ).toBeEnabled()
  })
})
