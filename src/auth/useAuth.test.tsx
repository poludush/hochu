import { act, renderHook, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { Session } from "@supabase/supabase-js"
import { useAuth } from "./useAuth"
import {
  createFakeSupabaseAuth,
  type FakeSupabaseAuthOptions,
} from "../test/fakeSupabaseAuth"
import { makeUser } from "../test/factories"

const holder = vi.hoisted(() => ({
  configured: true,
  client: null as unknown,
}))

vi.mock("../lib/supabase", () => ({
  get isSupabaseConfigured() {
    return holder.configured
  },
  get supabase() {
    return holder.client
  },
}))

const user = makeUser({ id: "user-1", email: "anna@example.com" })
const session = { user } as Session

function setup(options: FakeSupabaseAuthOptions = {}) {
  const fake = createFakeSupabaseAuth(options)
  holder.client = fake.client

  return { fake, ...renderHook(() => useAuth()) }
}

beforeEach(() => {
  holder.configured = true
  holder.client = null
})

describe("useAuth: чтение сессии", () => {
  it("пока сессия не прочитана, статус loading и getSession вызван один раз", () => {
    const fake = createFakeSupabaseAuth()
    fake.getSession.mockReturnValue(new Promise(() => {}))
    holder.client = fake.client

    const { result } = renderHook(() => useAuth())

    expect(result.current.status).toBe("loading")
    expect(result.current.user).toBeNull()
    expect(fake.getSession).toHaveBeenCalledTimes(1)
  })

  it("сохранённая сессия даёт signed-in и пользователя", async () => {
    const { result, fake } = setup({ session })

    await waitFor(() => expect(result.current.status).toBe("signed-in"))

    expect(result.current.user?.id).toBe("user-1")
    expect(result.current.user?.email).toBe("anna@example.com")
    expect(fake.onAuthStateChange).toHaveBeenCalledTimes(1)
  })

  it("без сессии даёт signed-out и null", async () => {
    const { result } = setup({ session: null })

    await waitFor(() => expect(result.current.status).toBe("signed-out"))

    expect(result.current.user).toBeNull()
  })

  it("ошибка getSession не блокирует вход: статус signed-out", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    const { result } = setup({
      getSessionError: { message: "Failed to fetch" },
    })

    await waitFor(() => expect(result.current.status).toBe("signed-out"))

    expect(result.current.user).toBeNull()
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
  })

  it("событие от Supabase обновляет статус в обе стороны", async () => {
    const { result, fake } = setup({ session: null })

    await waitFor(() => expect(result.current.status).toBe("signed-out"))

    act(() => fake.emit("SIGNED_IN", session))
    expect(result.current.status).toBe("signed-in")
    expect(result.current.user?.id).toBe("user-1")

    act(() => fake.emit("SIGNED_OUT", null))
    expect(result.current.status).toBe("signed-out")
    expect(result.current.user).toBeNull()
  })

  it("при размонтировании отписывается от onAuthStateChange", async () => {
    const { result, fake, unmount } = setup({ session })

    await waitFor(() => expect(result.current.status).toBe("signed-in"))

    unmount()

    expect(fake.unsubscribe).toHaveBeenCalledTimes(1)
  })
})

describe("useAuth: вход и выход", () => {
  it("вход нормализует почту и переводит в signed-in", async () => {
    const { result, fake } = setup({
      session: null,
      signInResult: { data: { user }, error: null },
    })

    await waitFor(() => expect(result.current.status).toBe("signed-out"))

    await act(async () => {
      await result.current.signIn(" Test@Mail.RU ", "secret1")
    })

    expect(fake.signInWithPassword).toHaveBeenCalledWith({
      email: "test@mail.ru",
      password: "secret1",
    })
    expect(result.current.status).toBe("signed-in")
    expect(result.current.user?.id).toBe("user-1")
  })

  it("ошибка входа бросает русский текст и оставляет signed-out", async () => {
    const { result } = setup({
      session: null,
      signInResult: {
        data: { user: null },
        error: {
          message: "Invalid login credentials",
          code: "invalid_credentials",
        },
      },
    })

    await waitFor(() => expect(result.current.status).toBe("signed-out"))

    await act(async () => {
      await expect(
        result.current.signIn("anna@mail.ru", "wrong1"),
      ).rejects.toThrow(
        "Неверная почта или пароль. Проверьте раскладку и попробуйте снова.",
      )
    })

    expect(result.current.status).toBe("signed-out")
    expect(result.current.user).toBeNull()
  })

  it("выход вызывает signOut и переводит в signed-out", async () => {
    const { result, fake } = setup({ session })

    await waitFor(() => expect(result.current.status).toBe("signed-in"))

    await act(async () => {
      await result.current.signOut()
    })

    expect(fake.signOut).toHaveBeenCalledTimes(1)
    expect(result.current.status).toBe("signed-out")
    expect(result.current.user).toBeNull()
  })

  it("ошибка выхода бросает текст и сохраняет пользователя", async () => {
    const { result } = setup({
      session,
      signOutError: { message: "Failed to fetch" },
    })

    await waitFor(() => expect(result.current.status).toBe("signed-in"))

    await act(async () => {
      await expect(result.current.signOut()).rejects.toThrow(
        "Нет связи с сервером. Проверьте подключение и попробуйте снова.",
      )
    })

    expect(result.current.status).toBe("signed-in")
    expect(result.current.user?.id).toBe("user-1")
  })

  it("без настроенного Supabase статус unconfigured, вход запрещён", async () => {
    holder.configured = false
    holder.client = null

    const { result } = renderHook(() => useAuth())

    expect(result.current.status).toBe("unconfigured")

    await act(async () => {
      await expect(
        result.current.signIn("anna@mail.ru", "secret1"),
      ).rejects.toThrow("Подключение к Supabase не настроено.")
    })

    await act(async () => {
      await result.current.signOut()
    })

    expect(result.current.status).toBe("unconfigured")
  })
})
