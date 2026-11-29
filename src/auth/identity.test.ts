import { describe, expect, it } from "vitest"
import {
  displayNameFromEmail,
  initialOf,
  isValidEmail,
  isValidPassword,
  normalizeEmail,
} from "./identity"

describe("identity", () => {
  it("normalizeEmail обрезает пробелы и приводит к нижнему регистру", () => {
    expect(normalizeEmail("  Anna@Mail.RU ")).toBe("anna@mail.ru")
  })

  it("isValidEmail принимает обычный адрес и отклоняет опечатки", () => {
    expect(isValidEmail("anna@mail.ru")).toBe(true)
    expect(isValidEmail("anna@mail")).toBe(false)
    expect(isValidEmail("anna mail.ru")).toBe(false)
    expect(isValidEmail("anna@mail ru")).toBe(false)
    expect(isValidEmail("")).toBe(false)
  })

  it("isValidPassword требует минимум 6 символов", () => {
    expect(isValidPassword("12345")).toBe(false)
    expect(isValidPassword("123456")).toBe(true)
  })

  it("displayNameFromEmail берёт локальную часть, иначе Пользователь", () => {
    expect(displayNameFromEmail(" Anna@Mail.RU ")).toBe("anna")
    expect(displayNameFromEmail("")).toBe("Пользователь")
  })

  it("initialOf возвращает заглавную первую букву или ?", () => {
    expect(initialOf("анна")).toBe("А")
    expect(initialOf("  ")).toBe("?")
  })
})
