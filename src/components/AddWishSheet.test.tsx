import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { AddWishSheet } from "./AddWishSheet"

function renderSheet() {
  const onAdd = vi.fn().mockResolvedValue(undefined)
  const onClose = vi.fn()

  render(<AddWishSheet onAdd={onAdd} onClose={onClose} isOpen />)

  return { onAdd, onClose }
}

function fillValidDraft() {
  fireEvent.change(screen.getByLabelText("Название желания"), {
    target: { value: "  Пад тай  " },
  })
  fireEvent.click(screen.getByRole("button", { name: "Еда" }))
}

describe("AddWishSheet", () => {
  it("в режиме добавления заголовок «Добавить желание»", () => {
    renderSheet()

    expect(
      screen.getByRole("heading", { name: "Добавить желание" }),
    ).toBeInTheDocument()
  })

  it("без названия и категории кнопка «Добавить» неактивна", () => {
    renderSheet()

    expect(screen.getByRole("button", { name: "Добавить" })).toBeDisabled()
  })

  it("пустое название после blur даёт ошибку и aria-invalid", () => {
    renderSheet()
    const title = screen.getByLabelText("Название желания")

    fireEvent.blur(title)

    expect(screen.getByText("Введите название")).toBeInTheDocument()
    expect(title).toHaveAttribute("aria-invalid", "true")
  })

  it("без категории показывает серую подсказку, а по Enter — красную ошибку", () => {
    const { onAdd } = renderSheet()
    const title = screen.getByLabelText("Название желания")

    fireEvent.change(title, { target: { value: "Пад тай" } })
    fireEvent.blur(title)

    const hint = screen.getByText("Выберите категорию")
    expect(hint).not.toHaveClass("!text-[var(--danger)]")

    fireEvent.keyDown(title, { key: "Enter" })

    expect(screen.getByText("Выберите категорию")).toHaveClass(
      "!text-[var(--danger)]",
    )
    expect(onAdd).not.toHaveBeenCalled()
  })

  it("после выбора категории подсказка исчезает и кнопка активна", () => {
    renderSheet()
    const title = screen.getByLabelText("Название желания")

    fireEvent.change(title, { target: { value: "Пад тай" } })
    fireEvent.blur(title)
    fireEvent.click(screen.getByRole("button", { name: "Еда" }))

    expect(screen.queryByText("Выберите категорию")).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Добавить" })).toBeEnabled()
  })

  it("невалидная ссылка блокирует сохранение и фокусит поле", () => {
    const { onAdd } = renderSheet()
    fillValidDraft()

    const url = screen.getByLabelText("Ссылка")
    fireEvent.change(url, { target: { value: "ftp://example.com" } })
    fireEvent.click(screen.getByRole("button", { name: "Добавить" }))

    expect(
      screen.getByText("Ссылка должна начинаться с http:// или https://"),
    ).toBeInTheDocument()
    expect(onAdd).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(url)
  })

  it("отправляет обрезанные значения", async () => {
    const { onAdd } = renderSheet()
    fillValidDraft()
    fireEvent.change(screen.getByLabelText("Ссылка"), {
      target: { value: " https://example.com " },
    })

    fireEvent.click(screen.getByRole("button", { name: "Добавить" }))

    await waitFor(() =>
      expect(onAdd).toHaveBeenCalledWith(
        "Пад тай",
        "food",
        "https://example.com",
      ),
    )
  })

  it("при ошибке сохранения форма остаётся с введёнными значениями", async () => {
    const onAdd = vi.fn().mockRejectedValue(new Error("fail"))
    const onClose = vi.fn()
    render(<AddWishSheet onAdd={onAdd} onClose={onClose} isOpen />)

    fillValidDraft()
    fireEvent.click(screen.getByRole("button", { name: "Добавить" }))

    expect(
      await screen.findByText(
        "Не удалось сохранить. Проверьте доступ к хранилищу и попробуйте ещё раз.",
      ),
    ).toBeInTheDocument()
    expect(screen.getByLabelText("Название желания")).toHaveValue("  Пад тай  ")
    expect(onClose).not.toHaveBeenCalled()
  })

  it("ограничивает название 120 символами и отправляет его целиком", async () => {
    const { onAdd } = renderSheet()
    const title = "Ж".repeat(120)
    const input = screen.getByLabelText("Название желания")

    expect(input).toHaveAttribute("maxlength", "120")

    fireEvent.change(input, { target: { value: title } })
    fireEvent.click(screen.getByRole("button", { name: "Еда" }))
    fireEvent.click(screen.getByRole("button", { name: "Добавить" }))

    await waitFor(() =>
      expect(onAdd).toHaveBeenCalledWith(title, "food", undefined),
    )
  })
})
