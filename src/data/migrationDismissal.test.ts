import { afterEach, describe, expect, it, vi } from "vitest"
import {
  MIGRATION_DISMISSED_KEY,
  clearMigrationDismissal,
  dismissMigration,
  isMigrationDismissed,
} from "./migrationDismissal"

afterEach(() => {
  vi.unstubAllGlobals()
  window.localStorage.clear()
})

describe("migrationDismissal", () => {
  it("по умолчанию отказ не запомнен", () => {
    expect(isMigrationDismissed("user-1")).toBe(false)
  })

  it("запоминает отказ только для своего пользователя", () => {
    dismissMigration("user-1")

    expect(isMigrationDismissed("user-1")).toBe(true)
    expect(isMigrationDismissed("user-2")).toBe(false)
  })

  it("новый отказ заменяет предыдущий", () => {
    dismissMigration("user-1")
    dismissMigration("user-2")

    expect(isMigrationDismissed("user-1")).toBe(false)
    expect(isMigrationDismissed("user-2")).toBe(true)
  })

  it("сбрасывает отказ", () => {
    dismissMigration("user-1")
    clearMigrationDismissal()

    expect(isMigrationDismissed("user-1")).toBe(false)
  })

  it("битые данные не считаются отказом", () => {
    window.localStorage.setItem(MIGRATION_DISMISSED_KEY, "{broken")

    expect(isMigrationDismissed("user-1")).toBe(false)
  })

  it("не падает, если localStorage недоступен", () => {
    vi.stubGlobal("localStorage", undefined)

    expect(() => dismissMigration("user-1")).not.toThrow()
    expect(isMigrationDismissed("user-1")).toBe(false)
    expect(() => clearMigrationDismissal()).not.toThrow()
  })
})
