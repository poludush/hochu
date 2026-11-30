import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { AddWishSheet } from "./AddWishSheet"

function renderSheet() {
  const onAdd = vi.fn().mockResolvedValue(undefined)
  const onClose = vi.fn()

  const view = render(<AddWishSheet onAdd={onAdd} onClose={onClose} isOpen />)

  return { onAdd, onClose, view }
}

describe("AddWishSheet: поведение диалога", () => {
  it("Escape закрывает форму", () => {
    const { onClose } = renderSheet()

    fireEvent(
      screen.getByRole("dialog"),
      new Event("cancel", { cancelable: true }),
    )

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it("клик по оверлею закрывает форму", () => {
    const { onClose } = renderSheet()

    fireEvent.click(screen.getByRole("dialog"))

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it("клик внутри панели не закрывает форму", () => {
    const { onClose } = renderSheet()

    fireEvent.click(screen.getByLabelText("Название желания"))

    expect(onClose).not.toHaveBeenCalled()
  })

  it("блокирует скролл body на время открытия и возвращает его после", () => {
    const { view } = renderSheet()

    expect(document.body.style.overflow).toBe("hidden")

    view.unmount()

    expect(document.body.style.overflow).toBe("")
  })
})
