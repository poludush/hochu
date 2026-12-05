import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { User } from "@supabase/supabase-js"
import App from "./App"
import type { AuthStatus } from "./auth/useAuth"
import { STORAGE_KEY, type CatalogLoad } from "./data/wishRepository"
import type { Wish } from "./types"
import {
  createFakeWishRepository,
  type FakeWishRepositoryOptions,
} from "./test/fakeWishRepository"
import { makeUser, makeWish } from "./test/factories"

const migration = vi.hoisted(() => ({
  hasLocalMigrationFlag: vi.fn(() => false),
  migrateLocalWishes: vi.fn(async () => {}),
  markLocalMigrated: vi.fn(async () => {}),
}))

const state = vi.hoisted(() => ({
  auth: {
    status: "signed-in" as AuthStatus,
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
  isSupabaseConfigured: true,
  supabase: { mocked: true },
}))

vi.mock("./auth/useAuth", () => ({
  useAuth: () => state.auth,
}))

vi.mock("./data/catalog", () => ({
  openCloudCatalog: state.openCloudCatalog,
}))

vi.mock("./data/localMigration", () => migration)

function seedLocal(items: Wish[]) {
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ version: 1, items }),
  )
}

function renderCatalog(options: FakeWishRepositoryOptions = {}) {
  const repository = createFakeWishRepository(options)
  const load = options.load ?? ({ status: "ready", items: [], storage: "cloud" } satisfies CatalogLoad)

  state.auth.status = "signed-in"
  state.auth.user = makeUser({ id: "user-1" })
  state.openCloudCatalog.mockResolvedValue({ repository, load })

  const result = render(<App />)

  return { repository, ...result }
}

beforeEach(() => {
  state.auth.status = "signed-in"
  state.auth.user = makeUser({ id: "user-1" })
  state.openCloudCatalog.mockReset()
  migration.hasLocalMigrationFlag.mockReset()
  migration.hasLocalMigrationFlag.mockReturnValue(false)
  migration.migrateLocalWishes.mockReset()
  migration.migrateLocalWishes.mockResolvedValue(undefined)
  migration.markLocalMigrated.mockReset()
  migration.markLocalMigrated.mockResolvedValue(undefined)
})

describe("App: перенос локальных желаний", () => {
  it("предлагает перенос, если на устройстве есть желания и нет отметки", async () => {
    const local = [
      makeWish({ id: "w1", title: "Пад тай" }),
      makeWish({ id: "w2", title: "Суши" }),
    ]
    seedLocal(local)

    renderCatalog()

    expect(
      await screen.findByRole("heading", { name: "Перенести желания?" }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/На этом устройстве есть 2 желания/),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Перенести" }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Не сейчас" }),
    ).toBeInTheDocument()
  })

  it("не предлагает перенос, если отметка local_migrated уже стоит", async () => {
    migration.hasLocalMigrationFlag.mockReturnValue(true)
    seedLocal([makeWish({ id: "w1", title: "Пад тай" })])

    renderCatalog()

    await screen.findByText("Пока пусто")

    expect(
      screen.queryByRole("heading", { name: "Перенести желания?" }),
    ).not.toBeInTheDocument()
  })

  it("«Перенести» отправляет желания, перезагружает каталог и ставит отметку", async () => {
    const local = [
      makeWish({ id: "w1", title: "Пад тай" }),
      makeWish({ id: "w2", title: "Суши" }),
    ]
    seedLocal(local)

    const { repository } = renderCatalog()

    await screen.findByRole("heading", { name: "Перенести желания?" })

    fireEvent.click(screen.getByRole("button", { name: "Перенести" }))

    await waitFor(() =>
      expect(migration.migrateLocalWishes).toHaveBeenCalledWith(
        expect.anything(),
        "user-1",
        [local[0], local[1]],
      ),
    )
    await waitFor(() => expect(repository.retry).toHaveBeenCalledTimes(1))
    await waitFor(() =>
      expect(migration.markLocalMigrated).toHaveBeenCalledTimes(1),
    )

    expect(
      screen.queryByRole("heading", { name: "Перенести желания?" }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole("status")).toHaveTextContent(
      "Перенесено в аккаунт: 2 желания",
    )
  })

  it("битые локальные данные не блокируют вход и предлагают скачать копию", async () => {
    window.localStorage.setItem(STORAGE_KEY, "{broken")

    renderCatalog()

    expect(
      await screen.findByRole("heading", {
        name: "Локальные данные не читаются",
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Скачать копию" }),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Продолжить" }))

    expect(
      screen.queryByRole("heading", { name: "Локальные данные не читаются" }),
    ).not.toBeInTheDocument()
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe("{broken")
  })

  it("ошибка переноса остаётся в диалоге и не ставит отметку", async () => {
    migration.migrateLocalWishes.mockRejectedValue(
      new Error(
        "Нет связи с сервером. Локальные желания не изменены, попробуйте снова.",
      ),
    )
    seedLocal([makeWish({ id: "w1", title: "Пад тай" })])

    renderCatalog()

    await screen.findByRole("heading", { name: "Перенести желания?" })

    fireEvent.click(screen.getByRole("button", { name: "Перенести" }))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Нет связи с сервером. Локальные желания не изменены, попробуйте снова.",
    )
    expect(
      screen.getByRole("heading", { name: "Перенести желания?" }),
    ).toBeInTheDocument()
    expect(migration.markLocalMigrated).not.toHaveBeenCalled()
  })

  it("«Не сейчас» закрывает диалог и не переносит данные", async () => {
    seedLocal([makeWish({ id: "w1", title: "Пад тай" })])

    renderCatalog()

    await screen.findByRole("heading", { name: "Перенести желания?" })

    fireEvent.click(screen.getByRole("button", { name: "Не сейчас" }))

    expect(
      screen.queryByRole("heading", { name: "Перенести желания?" }),
    ).not.toBeInTheDocument()
    expect(migration.migrateLocalWishes).not.toHaveBeenCalled()
    expect(migration.markLocalMigrated).not.toHaveBeenCalled()
  })

  it("«Не сейчас» не повторяется после обновления страницы", async () => {
    seedLocal([makeWish({ id: "w1", title: "Пад тай" })])

    const { unmount } = renderCatalog()

    await screen.findByRole("heading", { name: "Перенести желания?" })
    fireEvent.click(screen.getByRole("button", { name: "Не сейчас" }))

    expect(
      screen.queryByRole("heading", { name: "Перенести желания?" }),
    ).not.toBeInTheDocument()

    unmount()
    renderCatalog()

    await screen.findByText("Пока пусто")
    expect(
      screen.queryByRole("heading", { name: "Перенести желания?" }),
    ).not.toBeInTheDocument()
  })

  it("отказ не скрывает предложение другому аккаунту", async () => {
    seedLocal([makeWish({ id: "w1", title: "Пад тай" })])

    const { rerender } = renderCatalog()

    await screen.findByRole("heading", { name: "Перенести желания?" })
    fireEvent.click(screen.getByRole("button", { name: "Не сейчас" }))

    state.auth.user = makeUser({ id: "user-2" })
    rerender(<App />)

    expect(
      await screen.findByRole("heading", { name: "Перенести желания?" }),
    ).toBeInTheDocument()
  })

  it("выход из аккаунта снова предлагает перенос", async () => {
    seedLocal([makeWish({ id: "w1", title: "Пад тай" })])

    const { rerender } = renderCatalog()

    await screen.findByRole("heading", { name: "Перенести желания?" })
    fireEvent.click(screen.getByRole("button", { name: "Не сейчас" }))

    state.auth.status = "signed-out"
    state.auth.user = null
    rerender(<App />)

    state.auth.status = "signed-in"
    state.auth.user = makeUser({ id: "user-1" })
    rerender(<App />)

    expect(
      await screen.findByRole("heading", { name: "Перенести желания?" }),
    ).toBeInTheDocument()
  })
})
