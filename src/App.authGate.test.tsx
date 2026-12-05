import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { User } from "@supabase/supabase-js"
import App from "./App"
import type { AuthStatus } from "./auth/useAuth"
import { createFakeWishRepository } from "./test/fakeWishRepository"
import { makeUser } from "./test/factories"

const state = vi.hoisted(() => ({
  configured: true,
  auth: {
    status: "signed-out" as AuthStatus,
    user: null as User | null,
    linkError: null as string | null,
    signIn: vi.fn(async () => {}),
    signUp: vi.fn(async () => "check-email" as const),
    resendConfirmation: vi.fn(async () => {}),
    recovery: false,
    requestPasswordReset: vi.fn(async () => {}),
    updatePassword: vi.fn(async () => {}),
    finishRecovery: vi.fn(),
    signOut: vi.fn(async () => {}),
    dismissLinkError: vi.fn(),
  },
  openCloudCatalog: vi.fn(),
}))

vi.mock("./lib/supabase", () => ({
  get isSupabaseConfigured() {
    return state.configured
  },
  supabase: { mocked: true },
}))

vi.mock("./auth/useAuth", () => ({
  useAuth: () => state.auth,
}))

vi.mock("./data/catalog", () => ({
  openCloudCatalog: state.openCloudCatalog,
}))

function signedOut() {
  state.auth.status = "signed-out"
  state.auth.user = null
  state.auth.recovery = false
}

/** Счётчик в шапке разбит на элементы, поэтому читаем текст целиком. */
function headerCount(): string {
  const node = document.querySelector(".app-header__count")
  return node?.textContent?.replace(/\s+/g, " ").trim() ?? ""
}

beforeEach(() => {
  state.configured = true
  signedOut()
  state.auth.linkError = null
  state.auth.signIn.mockClear()
  state.auth.signUp.mockClear()
  state.auth.resendConfirmation.mockClear()
  state.auth.requestPasswordReset.mockClear()
  state.auth.updatePassword.mockClear()
  state.auth.finishRecovery.mockClear()
  state.auth.signOut.mockClear()
  state.auth.dismissLinkError.mockClear()
  state.openCloudCatalog.mockReset()
  state.openCloudCatalog.mockResolvedValue({
    repository: createFakeWishRepository(),
    load: { status: "ready", items: [], storage: "cloud" },
  })
})

describe("App: гейт входа", () => {
  it("без env показывает экран настройки Supabase", () => {
    state.configured = false

    render(<App />)

    expect(
      screen.getByRole("heading", {
        name: "Не настроено подключение к Supabase",
      }),
    ).toBeInTheDocument()
    expect(screen.queryByText("Войдите в аккаунт")).not.toBeInTheDocument()
  })

  it("пока читается сессия, показывает «Проверяем вход…» без формы", () => {
    state.auth.status = "loading"

    render(<App />)

    expect(screen.getByText("Проверяем вход…")).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Войти" }),
    ).not.toBeInTheDocument()
  })

  it("без пользователя сразу показывает форму входа", () => {
    render(<App />)

    expect(
      screen.getByRole("heading", { name: "Войдите в аккаунт" }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText("Почта")).toBeInTheDocument()
    expect(screen.getByLabelText("Пароль")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Зарегистрироваться" }),
    ).toBeInTheDocument()
  })

  it("с пользователем показывает каталог и передаёт его id в загрузку", async () => {
    state.auth.status = "signed-in"
    state.auth.user = makeUser({ id: "user-7" })

    render(<App />)

    expect(await screen.findByText("Пока пусто")).toBeInTheDocument()
    expect(headerCount()).toBe("0 желаний")
    expect(state.openCloudCatalog).toHaveBeenCalledTimes(1)
    expect(state.openCloudCatalog.mock.calls[0]?.[1]).toBe("user-7")
  })

  it("после выхода возвращает на гейт и показывает уведомление", async () => {
    state.auth.status = "signed-in"
    state.auth.user = makeUser({ email: "anna@example.com" })
    state.auth.signOut.mockImplementation(async () => {
      signedOut()
    })

    render(<App />)
    await screen.findByText("Пока пусто")

    fireEvent.click(
      screen.getByRole("button", { name: /^Профиль: anna, anna@example\.com$/ }),
    )
    fireEvent.click(screen.getByRole("button", { name: "Выйти" }))
    fireEvent.click(await screen.findByRole("button", { name: "Выйти" }))

    await waitFor(() => expect(state.auth.signOut).toHaveBeenCalledTimes(1))

    expect(
      await screen.findByText("Вы вышли. Желания сохранены в аккаунте."),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Войдите в аккаунт" }),
    ).toBeInTheDocument()
  })
})

describe("App: регистрация и ссылка из письма", () => {
  it("ссылка «Зарегистрироваться» открывает форму регистрации", () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText("Почта"), {
      target: { value: "anna@mail.ru" },
    })
    fireEvent.click(
      screen.getByRole("button", {
        name: "Зарегистрироваться",
      }),
    )

    expect(
      screen.getByRole("heading", { name: "Регистрация" }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText("Имя")).toBeInTheDocument()
    expect(screen.getByLabelText("Почта")).toHaveValue("anna@mail.ru")
    expect(screen.getByLabelText("Повторите пароль")).toBeInTheDocument()
  })

  it("вход до подтверждения открывает проверку почты", async () => {
    state.auth.signIn.mockRejectedValue(
      new Error(
        "Почта не подтверждена. Перейдите по ссылке из письма или запросите новое.",
      ),
    )

    render(<App />)

    fireEvent.change(screen.getByLabelText("Почта"), {
      target: { value: "anna@mail.ru" },
    })
    fireEvent.change(screen.getByLabelText("Пароль"), {
      target: { value: "secret1" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Войти" }))

    expect(
      await screen.findByRole("heading", { name: "Проверьте почту" }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Отправить ещё раз" }),
    ).toBeEnabled()
  })

  it("показывает ошибку устаревшей ссылки и позволяет её закрыть", () => {
    state.auth.linkError =
      "Ссылка устарела или уже использована. Войдите, чтобы получить новое письмо."

    render(<App />)

    expect(screen.getByRole("status")).toHaveTextContent(
      "Ссылка устарела или уже использована.",
    )

    fireEvent.click(screen.getByRole("button", { name: "Понятно" }))

    expect(state.auth.dismissLinkError).toHaveBeenCalledTimes(1)
  })

  it("«Забыли пароль?» запрашивает письмо и показывает восстановление", async () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText("Почта"), {
      target: { value: " Anna@Mail.RU " },
    })
    fireEvent.click(screen.getByRole("button", { name: "Забыли пароль?" }))

    expect(
      screen.getByRole("heading", { name: "Восстановление пароля" }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText("Почта")).toHaveValue("anna@mail.ru")

    fireEvent.click(screen.getByRole("button", { name: "Отправить ссылку" }))

    await waitFor(() =>
      expect(state.auth.requestPasswordReset).toHaveBeenCalledWith(
        "anna@mail.ru",
      ),
    )
    expect(
      await screen.findByRole("heading", { name: "Проверьте почту" }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Мы отправили ссылку для восстановления пароля/),
    ).toBeInTheDocument()
  })
})
