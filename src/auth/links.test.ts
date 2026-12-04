import { afterEach, describe, expect, it } from "vitest"
import { buildEmailRedirect, clearAuthLink, readAuthLink } from "./links"

afterEach(() => {
  window.history.replaceState(null, "", "/")
})

describe("buildEmailRedirect", () => {
  it("возвращает адрес приложения с учётом BASE_URL", () => {
    expect(buildEmailRedirect()).toBe(`${window.location.origin}/`)
  })
})

describe("readAuthLink", () => {
  it("распознаёт ссылку подтверждения почты", () => {
    expect(
      readAuthLink("#access_token=abc&refresh_token=def&type=signup"),
    ).toEqual({
      type: "signup",
      errorCode: null,
      errorDescription: null,
    })
  })

  it("распознаёт ссылку восстановления", () => {
    expect(readAuthLink("#access_token=abc&type=recovery")?.type).toBe(
      "recovery",
    )
  })

  it("читает ошибку из ссылки", () => {
    expect(
      readAuthLink(
        "#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid",
      ),
    ).toEqual({
      type: "error",
      errorCode: "otp_expired",
      errorDescription: "Email link is invalid",
    })
  })

  it("без hash или с чужими параметрами возвращает null", () => {
    expect(readAuthLink("")).toBeNull()
    expect(readAuthLink("#section-2")).toBeNull()
  })
})

describe("clearAuthLink", () => {
  it("убирает hash, сохраняя путь и query", () => {
    window.history.replaceState(null, "", "/hochu/?x=1#access_token=abc")

    clearAuthLink()

    expect(window.location.hash).toBe("")
    expect(window.location.pathname).toBe("/hochu/")
    expect(window.location.search).toBe("?x=1")
  })
})
