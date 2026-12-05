import { afterEach, describe, expect, it, vi } from "vitest"
import {
  clearRecoveryPending,
  isRecoveryPending,
  markRecoveryPending,
} from "./recovery"

afterEach(() => {
  vi.unstubAllGlobals()
  window.sessionStorage.clear()
})

describe("recovery", () => {
  it("по умолчанию восстановление не начато", () => {
    expect(isRecoveryPending()).toBe(false)
  })

  it("запоминает и сбрасывает восстановление", () => {
    markRecoveryPending()
    expect(isRecoveryPending()).toBe(true)

    clearRecoveryPending()
    expect(isRecoveryPending()).toBe(false)
  })

  it("не падает, если sessionStorage недоступен", () => {
    vi.stubGlobal("sessionStorage", undefined)

    expect(() => markRecoveryPending()).not.toThrow()
    expect(isRecoveryPending()).toBe(false)
    expect(() => clearRecoveryPending()).not.toThrow()
  })
})
