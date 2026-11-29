import { beforeEach, describe, expect, it } from "vitest"
import { readLocalCatalogSnapshot, STORAGE_KEY } from "./wishRepository"
import { makeWish } from "../test/factories"

describe("readLocalCatalogSnapshot", () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it("без ключа возвращает empty", () => {
    expect(readLocalCatalogSnapshot()).toEqual({ status: "empty" })
  })

  it("валидный JSON возвращает ready, элементы и исходную строку", () => {
    const wish = makeWish()
    const raw = JSON.stringify({ version: 1, items: [wish] })
    window.localStorage.setItem(STORAGE_KEY, raw)

    const snapshot = readLocalCatalogSnapshot()

    expect(snapshot.status).toBe("ready")
    if (snapshot.status !== "ready") {
      throw new Error("Ожидался статус ready")
    }

    expect(snapshot.items).toEqual([wish])
    expect(snapshot.raw).toBe(raw)
  })

  it("битый JSON возвращает invalid/corrupt и сохраняет raw", () => {
    window.localStorage.setItem(STORAGE_KEY, "{not json")

    expect(readLocalCatalogSnapshot()).toEqual({
      status: "invalid",
      reason: "corrupt",
      raw: "{not json",
    })
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe("{not json")
  })

  it("неподдерживаемая версия возвращает invalid/unsupported-version", () => {
    const raw = JSON.stringify({ version: 2, items: [] })
    window.localStorage.setItem(STORAGE_KEY, raw)

    expect(readLocalCatalogSnapshot()).toEqual({
      status: "invalid",
      reason: "unsupported-version",
      raw,
    })
  })

  it("запись без обязательного поля считается повреждённой", () => {
    const raw = JSON.stringify({
      version: 1,
      items: [{ id: "wish-1", title: "", category: "food", status: "want", createdAt: "2026-11-29T10:00:00.000Z" }],
    })
    window.localStorage.setItem(STORAGE_KEY, raw)

    expect(readLocalCatalogSnapshot()).toEqual({
      status: "invalid",
      reason: "corrupt",
      raw,
    })
  })
})
