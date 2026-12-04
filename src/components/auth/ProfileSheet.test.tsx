import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { ProfileSheet } from "./ProfileSheet"

function renderSheet(
  onSignOut = vi.fn().mockResolvedValue(undefined),
) {
  const onClose = vi.fn()

  render(
    <ProfileSheet
      name="Аня"
      email="anna@example.com"
      onClose={onClose}
      onSignOut={onSignOut}
    />,
  )

  return { onSignOut, onClose }
}

describe("ProfileSheet: поведение диалога", () => {
  it("Escape закрывает профиль", () => {
    const { onClose } = renderSheet()

    fireEvent(
      screen.getByRole("dialog"),
      new Event("cancel", { cancelable: true }),
    )

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it("клик по оверлею закрывает профиль", () => {
    const { onClose } = renderSheet()

    fireEvent.click(screen.getByRole("dialog"))

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it("выход требует подтверждения, «Отмена» возвращает кнопки", () => {
    const { onSignOut } = renderSheet()

    fireEvent.click(screen.getByRole("button", { name: "Выйти" }))

    expect(
      screen.getByRole("heading", { name: "Выйти из аккаунта?" }),
    ).toBeInTheDocument()
    expect(onSignOut).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole("button", { name: "Отмена" }))

    expect(
      screen.queryByRole("heading", { name: "Выйти из аккаунта?" }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Выйти" })).toBeEnabled()
    expect(onSignOut).not.toHaveBeenCalled()
  })

  it("ошибка выхода показывается и возвращает кнопку в рабочее состояние", async () => {
    const onSignOut = vi
      .fn()
      .mockRejectedValue(
        new Error("Нет связи с сервером. Проверьте подключение и попробуйте снова."),
      )
    renderSheet(onSignOut)

    fireEvent.click(screen.getByRole("button", { name: "Выйти" }))
    fireEvent.click(screen.getByRole("button", { name: "Выйти" }))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Нет связи с сервером. Проверьте подключение и попробуйте снова.",
    )
    expect(screen.getByRole("button", { name: "Выйти" })).toBeEnabled()
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("после «Выйти» фокус на вопросе подтверждения", async () => {
    const user = userEvent.setup()
    renderSheet()

    await user.click(screen.getByRole("button", { name: "Выйти" }))

    expect(
      screen.getByRole("heading", { name: "Выйти из аккаунта?" }),
    ).toHaveFocus()
  })

  it("«Отмена» возвращает фокус на кнопку «Выйти»", async () => {
    const user = userEvent.setup()
    renderSheet()

    await user.click(screen.getByRole("button", { name: "Выйти" }))
    await user.click(screen.getByRole("button", { name: "Отмена" }))

    expect(screen.getByRole("button", { name: "Выйти" })).toHaveFocus()
  })
})
