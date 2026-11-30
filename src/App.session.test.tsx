import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { Session } from "@supabase/supabase-js"
import App from "./App"
import {
  createFakeSupabaseAuth,
  type FakeSupabaseAuthOptions,
} from "./test/fakeSupabaseAuth"
import { createFakeWishRepository } from "./test/fakeWishRepository"
import { makeUser } from "./test/factories"

const holder = vi.hoisted(() => ({
  client: null as unknown,
}))

const catalog = vi.hoisted(() => ({
  openCloudCatalog: vi.fn(),
}))

vi.mock("./lib/supabase", () => ({
  isSupabaseConfigured: true,
  get supabase() {
    return holder.client
  },
}))

vi.mock("./data/catalog", () => ({
  openCloudCatalog: catalog.openCloudCatalog,
}))

const user = makeUser({ id: "user-9", email: "anna@example.com" })

function setupAuth(options: FakeSupabaseAuthOptions = {}) {
  const fake = createFakeSupabaseAuth(options)
  holder.client = fake.client

  return fake
}

beforeEach(() => {
  holder.client = null
  catalog.openCloudCatalog.mockReset()
  catalog.openCloudCatalog.mockResolvedValue({
    repository: createFakeWishRepository(),
    load: { status: "ready", items: [], storage: "cloud" },
  })
})

describe("App: сессия и вход через реальный useAuth", () => {
  it("сохранённая сессия сразу открывает каталог без гейта", async () => {
    setupAuth({ session: { user } as Session })

    render(<App />)

    expect(await screen.findByText("Пока пусто")).toBeInTheDocument()
    expect(screen.queryByText("Войдите в аккаунт")).not.toBeInTheDocument()
    expect(catalog.openCloudCatalog).toHaveBeenCalledTimes(1)
    expect(catalog.openCloudCatalog.mock.calls[0]?.[1]).toBe("user-9")
  })

  it("успешный вход через форму открывает каталог", async () => {
    const fake = setupAuth({
      session: null,
      signInResult: { data: { user }, error: null },
    })

    render(<App />)

    await screen.findByRole("heading", { name: "Войдите в аккаунт" })
    fireEvent.click(screen.getByRole("button", { name: "Войти" }))

    const dialog = screen.getByRole("dialog")
    fireEvent.change(within(dialog).getByLabelText("Почта"), {
      target: { value: " Test@Mail.RU " },
    })
    fireEvent.change(within(dialog).getByLabelText("Пароль"), {
      target: { value: "secret1" },
    })
    fireEvent.click(within(dialog).getByRole("button", { name: "Войти" }))

    await waitFor(() =>
      expect(fake.signInWithPassword).toHaveBeenCalledWith({
        email: "test@mail.ru",
        password: "secret1",
      }),
    )
    expect(await screen.findByText("Пока пусто")).toBeInTheDocument()
    expect(catalog.openCloudCatalog).toHaveBeenCalledTimes(1)
  })

  it("неверный пароль показывает ошибку в форме и оставляет гейт", async () => {
    setupAuth({
      session: null,
      signInResult: {
        data: { user: null },
        error: {
          message: "Invalid login credentials",
          code: "invalid_credentials",
        },
      },
    })

    render(<App />)

    await screen.findByRole("heading", { name: "Войдите в аккаунт" })
    fireEvent.click(screen.getByRole("button", { name: "Войти" }))

    const dialog = screen.getByRole("dialog")
    fireEvent.change(within(dialog).getByLabelText("Почта"), {
      target: { value: "anna@example.com" },
    })
    fireEvent.change(within(dialog).getByLabelText("Пароль"), {
      target: { value: "wrong1" },
    })
    fireEvent.click(within(dialog).getByRole("button", { name: "Войти" }))

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Неверная почта или пароль. Проверьте раскладку и попробуйте снова.",
    )
    expect(screen.queryByText("Пока пусто")).not.toBeInTheDocument()
    expect(catalog.openCloudCatalog).not.toHaveBeenCalled()
  })

  it("истёкшая сессия при загрузке показывает экран ошибки и «Войти заново»", async () => {
    const fake = setupAuth({ session: { user } as Session })

    catalog.openCloudCatalog.mockResolvedValue({
      repository: createFakeWishRepository(),
      load: {
        status: "read-error",
        reason: "session",
        raw: null,
        message: "Сессия истекла. Войдите снова.",
      },
    })

    render(<App />)

    expect(
      await screen.findByRole("heading", {
        name: "Не удалось загрузить желания",
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText("Сессия истекла. Войдите снова."),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Данные в аккаунте не изменены/),
    ).toBeInTheDocument()
    expect(document.querySelectorAll("[data-wish-id]")).toHaveLength(0)
    expect(document.querySelector(".fab")).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: "Войти заново" }))

    await waitFor(() => expect(fake.signOut).toHaveBeenCalledTimes(1))
    expect(
      await screen.findByRole("heading", { name: "Войдите в аккаунт" }),
    ).toBeInTheDocument()
  })
})
