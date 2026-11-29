import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { FilterChips } from "./FilterChips"
import type { FilterValue } from "../types"

const counts: Record<FilterValue, number> = {
  all: 3,
  food: 2,
  movies: 1,
  books: 0,
  places: 0,
  other: 0,
}

describe("FilterChips", () => {
  it("показывает все категории и счётчики", () => {
    render(<FilterChips value="all" counts={counts} onChange={vi.fn()} />)

    expect(screen.getByRole("button", { name: "Все" })).toHaveTextContent("3")
    expect(screen.getByRole("button", { name: "Еда" })).toHaveTextContent("2")
    expect(screen.getByRole("button", { name: "Фильмы" })).toHaveTextContent("1")
    expect(screen.getByRole("button", { name: "Книги" })).toHaveTextContent("0")
  })

  it("помечает выбранный чип через aria-pressed", () => {
    render(<FilterChips value="food" counts={counts} onChange={vi.fn()} />)

    expect(screen.getByRole("button", { name: "Еда" })).toHaveAttribute(
      "aria-pressed",
      "true",
    )
    expect(screen.getByRole("button", { name: "Все" })).toHaveAttribute(
      "aria-pressed",
      "false",
    )
  })

  it("по клику отдаёт выбранную категорию", () => {
    const onChange = vi.fn()
    render(<FilterChips value="all" counts={counts} onChange={onChange} />)

    fireEvent.click(screen.getByRole("button", { name: "Фильмы" }))
    expect(onChange).toHaveBeenCalledWith("movies")
  })
})
