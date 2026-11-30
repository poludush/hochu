import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { WishCard } from "./WishCard"
import { makeWish } from "../test/factories"

function renderCard(wish = makeWish()) {
  const onSetStatus = vi.fn()
  const onRemove = vi.fn()
  const onEdit = vi.fn()

  render(
    <ul>
      <WishCard
        wish={wish}
        highlighted={false}
        onSetStatus={onSetStatus}
        onRemove={onRemove}
        onEdit={onEdit}
      />
    </ul>,
  )

  return { onSetStatus, onRemove, onEdit }
}

describe("WishCard", () => {
  it("для want показывает скрытый статус и действие «Отметить»", () => {
    const wish = makeWish()
    const { onSetStatus } = renderCard(wish)

    expect(screen.getByText("Хочу попробовать")).toHaveClass("sr-only")
    expect(screen.queryByText("Попробовано")).not.toBeInTheDocument()

    const action = screen.getByRole("button", {
      name: "Отметить «Пад тай» как попробованное",
    })
    expect(action).toBeInTheDocument()

    fireEvent.click(action)
    expect(onSetStatus).toHaveBeenCalledWith(wish, "tried")
  })

  it("для tried показывает зелёную метку и действие «Вернуть»", () => {
    const wish = makeWish({ status: "tried" })
    const { onSetStatus } = renderCard(wish)

    expect(screen.getByText("Попробовано")).toHaveClass(
      "status-label--tried-status",
    )
    expect(screen.getByRole("listitem")).toHaveClass("wish-card--tried")

    const action = screen.getByRole("button", {
      name: "Вернуть «Пад тай» в желания",
    })
    fireEvent.click(action)
    expect(onSetStatus).toHaveBeenCalledWith(wish, "want")
  })

  it("показывает домен ссылки без www и безопасные атрибуты", () => {
    renderCard(makeWish({ url: "https://www.example.com/path" }))

    const link = screen.getByRole("link", { name: "example.com" })
    expect(link).toHaveAttribute("href", "https://www.example.com/path")
    expect(link).toHaveAttribute("target", "_blank")
    expect(link).toHaveAttribute("rel", "noopener noreferrer")
  })

  it("скрывает невалидную ссылку", () => {
    renderCard(makeWish({ url: "not-a-url" }))

    expect(screen.queryByRole("link")).not.toBeInTheDocument()
  })

  it("передаёт карточку в edit и delete", () => {
    const wish = makeWish()
    const { onEdit, onRemove } = renderCard(wish)

    fireEvent.click(
      screen.getByRole("button", { name: "Редактировать «Пад тай»" }),
    )
    expect(onEdit).toHaveBeenCalledWith(wish)

    fireEvent.click(screen.getByRole("button", { name: "Удалить «Пад тай»" }))
    expect(onRemove).toHaveBeenCalledWith(wish)
  })

  it("название из 120 символов показывается целиком", () => {
    const title = "Ж".repeat(120)
    renderCard(makeWish({ title }))

    const heading = screen.getByRole("heading", { level: 2, name: title })

    expect(heading).toHaveTextContent(title)
    expect(heading).toHaveClass("wish-card__title")
    expect(heading.textContent).toHaveLength(120)
  })
})
