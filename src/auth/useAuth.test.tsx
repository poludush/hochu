import { act, renderHook, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { Session } from "@supabase/supabase-js"
import { useAuth } from "./useAuth"
import { AUTH_TEXT } from "./messages"
import {
  isRecoveryPending,
  markRecoveryPending,
} from "./recovery"
import {
  createFakeSupabaseAuth,
  type FakeSupabaseAuthOptions,
} from "../test/fakeSupabaseAuth"
import { makeUser } from "../test/factories"

const holder = vi.hoisted(() => ({
  configured: true,
  client: null as unknown,
  link: null as unknown,
}))

vi.mock("../lib/supabase", () => ({
  get isSupabaseConfigured() {
    return holder.configured
  },
  get supabase() {
    return holder.client
  },
  get initialAuthLink() {
    return holder.link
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
  holder.link = null
  window.sessionStorage.clear()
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

describe("useAuth: регистрация", () => {
  it("без сессии возвращает check-email и передаёт redirect", async () => {
    const { result, fake } = setup({ session: null })

    await waitFor(() => expect(result.current.status).toBe("signed-out"))

    let outcome: string | null = null

    await act(async () => {
      outcome = await result.current.signUp(" New@Mail.RU ", "secret1")
    })

    expect(outcome).toBe("check-email")
    expect(fake.signUp).toHaveBeenCalledWith({
      email: "new@mail.ru",
      password: "secret1",
      options: { emailRedirectTo: expect.any(String) },
    })
    expect(result.current.status).toBe("signed-out")
  })

  it("передаёт необязательное имя в metadata", async () => {
    const { result, fake } = setup({ session: null })

    await waitFor(() => expect(result.current.status).toBe("signed-out"))

    await act(async () => {
      await result.current.signUp("anna@mail.ru", "secret1", "  Аня  ")
    })

    expect(fake.signUp).toHaveBeenCalledWith({
      email: "anna@mail.ru",
      password: "secret1",
      options: {
        emailRedirectTo: expect.any(String),
        data: { name: "Аня" },
      },
    })
  })

  it("если Supabase сразу вернул сессию, переводит в signed-in", async () => {
    const { result } = setup({
      session: null,
      signUpResult: {
        data: { user, session },
        error: null,
      },
    })

    await waitFor(() => expect(result.current.status).toBe("signed-out"))

    let outcome: string | null = null

    await act(async () => {
      outcome = await result.current.signUp("anna@example.com", "secret1")
    })

    expect(outcome).toBe("signed-in")
    expect(result.current.status).toBe("signed-in")
    expect(result.current.user?.id).toBe("user-1")
  })

  it("существующая почта не раскрывается: тот же check-email без ошибки", async () => {
    const { result } = setup({
      session: null,
      signUpResult: {
        data: { user: null, session: null },
        error: {
          message: "User already registered",
          code: "user_already_exists",
        },
      },
    })

    await waitFor(() => expect(result.current.status).toBe("signed-out"))

    let outcome: string | null = null

    await act(async () => {
      outcome = await result.current.signUp("anna@example.com", "secret1")
    })

    expect(outcome).toBe("check-email")
    expect(result.current.status).toBe("signed-out")
  })

  it("ошибка регистрации бросает русский текст", async () => {
    const { result } = setup({
      session: null,
      signUpResult: {
        data: { user: null, session: null },
        error: {
          message: "Signups not allowed for this instance",
          code: "signup_disabled",
        },
      },
    })

    await waitFor(() => expect(result.current.status).toBe("signed-out"))

    await act(async () => {
      await expect(
        result.current.signUp("anna@example.com", "secret1"),
      ).rejects.toThrow("Регистрация сейчас недоступна.")
    })
  })

  it("resend отправляет письмо подтверждения", async () => {
    const { result, fake } = setup({ session: null })

    await waitFor(() => expect(result.current.status).toBe("signed-out"))

    await act(async () => {
      await result.current.resendConfirmation(" Anna@Mail.RU ")
    })

    expect(fake.resend).toHaveBeenCalledWith({
      type: "signup",
      email: "anna@mail.ru",
      options: { emailRedirectTo: expect.any(String) },
    })
  })

  it("ошибка resend бросает понятный текст", async () => {
    const { result } = setup({
      session: null,
      resendError: { message: "Too many requests", status: 429 },
    })

    await waitFor(() => expect(result.current.status).toBe("signed-out"))

    await act(async () => {
      await expect(
        result.current.resendConfirmation("anna@mail.ru"),
      ).rejects.toThrow(
        "Слишком много попыток. Подождите немного и попробуйте снова.",
      )
    })
  })

  it("ошибка из ссылки в письме показывается и сбрасывается", async () => {
    holder.link = {
      type: "error",
      errorCode: "otp_expired",
      errorDescription: "Email link is invalid or has expired",
    }

    const { result } = setup({ session: null })

    await waitFor(() => expect(result.current.linkError).not.toBeNull())

    expect(result.current.linkError).toBe(
      "Ссылка устарела или уже использована. Войдите, чтобы получить новое письмо.",
    )

    act(() => result.current.dismissLinkError())

    expect(result.current.linkError).toBeNull()
  })
})

describe("useAuth: восстановление пароля", () => {
  it("ссылка восстановления с сессией включает режим и запоминает флаг", async () => {
    holder.link = {
      type: "recovery",
      errorCode: null,
      errorDescription: null,
    }

    const { result } = setup({ session })

    await waitFor(() => expect(result.current.status).toBe("signed-in"))

    expect(result.current.recovery).toBe(true)
    expect(isRecoveryPending()).toBe(true)
  })

  it("ссылка восстановления без сессии даёт ошибку и не включает режим", async () => {
    holder.link = {
      type: "recovery",
      errorCode: null,
      errorDescription: null,
    }

    const { result } = setup({ session: null })

    await waitFor(() => expect(result.current.status).toBe("signed-out"))

    expect(result.current.recovery).toBe(false)
    expect(result.current.linkError).toBe(AUTH_TEXT.linkFailed)
    expect(isRecoveryPending()).toBe(false)
  })

  it("ошибка getSession при ссылке восстановления даёт ошибку ссылки", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    holder.link = {
      type: "recovery",
      errorCode: null,
      errorDescription: null,
    }

    const { result } = setup({
      session: null,
      getSessionError: { message: "Failed to fetch" },
    })

    await waitFor(() => expect(result.current.status).toBe("signed-out"))

    expect(result.current.recovery).toBe(false)
    expect(result.current.linkError).toBe(AUTH_TEXT.linkFailed)

    warn.mockRestore()
  })

  it("событие PASSWORD_RECOVERY включает режим восстановления", async () => {
    const { result, fake } = setup({ session })

    await waitFor(() => expect(result.current.status).toBe("signed-in"))
    expect(result.current.recovery).toBe(false)

    act(() => fake.emit("PASSWORD_RECOVERY", session))

    expect(result.current.recovery).toBe(true)
    expect(isRecoveryPending()).toBe(true)
  })

  it("восстановление переживает перезагрузку через sessionStorage", async () => {
    markRecoveryPending()

    const { result } = setup({ session })

    await waitFor(() => expect(result.current.status).toBe("signed-in"))

    expect(result.current.recovery).toBe(true)
  })

  it("requestPasswordReset нормализует почту и передаёт redirectTo", async () => {
    const { result, fake } = setup({ session: null })

    await waitFor(() => expect(result.current.status).toBe("signed-out"))

    await act(async () => {
      await result.current.requestPasswordReset(" Anna@Mail.RU ")
    })

    expect(fake.resetPasswordForEmail).toHaveBeenCalledWith("anna@mail.ru", {
      redirectTo: expect.any(String),
    })
  })

  it("ошибка requestPasswordReset бросает понятный текст", async () => {
    const { result } = setup({
      session: null,
      resetPasswordError: { message: "Too many requests", status: 429 },
    })

    await waitFor(() => expect(result.current.status).toBe("signed-out"))

    await act(async () => {
      await expect(
        result.current.requestPasswordReset("anna@mail.ru"),
      ).rejects.toThrow(
        "Слишком много попыток. Подождите немного и попробуйте снова.",
      )
    })
  })

  it("updatePassword сохраняет пароль и снимает флаг, оставляя режим", async () => {
    markRecoveryPending()
    const { result, fake } = setup({ session })

    await waitFor(() => expect(result.current.recovery).toBe(true))

    await act(async () => {
      await result.current.updatePassword("secret2")
    })

    expect(fake.updateUser).toHaveBeenCalledWith({ password: "secret2" })
    expect(isRecoveryPending()).toBe(false)
    // Экран «Пароль обновлён» ещё показывается.
    expect(result.current.recovery).toBe(true)
  })

  it("ошибка updatePassword с тем же паролем объясняется понятным текстом", async () => {
    const { result } = setup({
      session,
      updateUserError: {
        message: "New password should be different from the old password.",
        code: "same_password",
      },
    })

    await waitFor(() => expect(result.current.status).toBe("signed-in"))

    await act(async () => {
      await expect(
        result.current.updatePassword("secret1"),
      ).rejects.toThrow(AUTH_TEXT.samePassword)
    })
  })

  it("finishRecovery выключает режим и снимает флаг", async () => {
    markRecoveryPending()
    const { result } = setup({ session })

    await waitFor(() => expect(result.current.recovery).toBe(true))

    act(() => result.current.finishRecovery())

    expect(result.current.recovery).toBe(false)
    expect(isRecoveryPending()).toBe(false)
  })

  it("выход сбрасывает восстановление", async () => {
    markRecoveryPending()
    const { result } = setup({ session })

    await waitFor(() => expect(result.current.recovery).toBe(true))

    await act(async () => {
      await result.current.signOut()
    })

    expect(result.current.recovery).toBe(false)
    expect(isRecoveryPending()).toBe(false)
  })
})
