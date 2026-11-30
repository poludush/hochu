import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { MigrationSheet } from "./MigrationSheet"

function renderSheet() {
  const onMigrate = vi.fn()
  const onDismiss = vi.fn()
  const onDownload = vi.fn()

  render(
    <MigrationSheet
      kind="valid"
      count={2}
      error={null}
      isMigrating={false}
      onMigrate={onMigrate}
      onDismiss={onDismiss}
      onDownload={onDownload}
    />,
  )

  return { onMigrate, onDismiss, onDownload }
}

describe("MigrationSheet: поведение диалога", () => {
  it("Escape закрывает предложение переноса", () => {
    const { onDismiss } = renderSheet()

    fireEvent(
      screen.getByRole("dialog"),
      new Event("cancel", { cancelable: true }),
    )

    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it("клик по оверлею закрывает предложение переноса", () => {
    const { onDismiss } = renderSheet()

    fireEvent.click(screen.getByRole("dialog"))

    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it("клик по кнопке «Не сейчас» не запускает перенос", () => {
    const { onDismiss, onMigrate } = renderSheet()

    fireEvent.click(screen.getByRole("button", { name: "Не сейчас" }))

    expect(onDismiss).toHaveBeenCalledTimes(1)
    expect(onMigrate).not.toHaveBeenCalled()
  })
})
