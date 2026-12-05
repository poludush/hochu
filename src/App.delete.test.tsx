import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { User } from "@supabase/supabase-js"
import App from "./App"
import type { AuthStatus } from "./auth/useAuth"
import type { CatalogLoad } from "./data/wishRepository"
import type { Wish } from "./types"
import {
  createFakeWishRepository,
  type FakeWishRepositoryOptions,
} from "./test/fakeWishRepository"
import { makeUser, makeWish } from "./test/factories"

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

function readyLoad(items: Wish[]): CatalogLoad {
  return { status: "ready", items, storage: "cloud" }
}

function renderCatalog(options: FakeWishRepositoryOptions = {}) {
  const repository = createFakeWishRepository(options)
  const load = options.load ?? readyLoad([])

  state.auth.status = "signed-in"
  state.auth.user = makeUser({ id: "user-1" })
  state.openCloudCatalog.mockResolvedValue({ repository, load })

  render(<App />)

  return repository
}

beforeEach(() => {
  state.auth.status = "signed-in"
  state.auth.user = makeUser({ id: "user-1" })
  state.openCloudCatalog.mockReset()
})

describe("App: ошибки удаления и отмены", () => {
  it("ошибка удаления оставляет карточку и не показывает «Удалено»", async () => {
    renderCatalog({
      load: readyLoad([makeWish({ id: "w1", title: "Пад тай" })]),
      fail: { remove: "Не удалось удалить желание. Изменения не сохранены." },
    })

    await screen.findByText("Пад тай")

    fireEvent.click(screen.getByRole("button", { name: "Удалить «Пад тай»" }))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Не удалось удалить желание. Изменения не сохранены.",
    )
    expect(
      screen.getByRole("heading", { level: 2, name: "Пад тай" }),
    ).toBeInTheDocument()
    expect(screen.queryByText("Удалено")).not.toBeInTheDocument()
    expect(screen.queryByText("Пока пусто")).not.toBeInTheDocument()
  })

  it("ошибка отмены удаления не возвращает карточку и показывает баннер", async () => {
    renderCatalog({
      load: readyLoad([makeWish({ id: "w1", title: "Пад тай" })]),
      fail: { restore: "Не удалось восстановить желание. Изменения не сохранены." },
    })

    await screen.findByText("Пад тай")

    fireEvent.click(screen.getByRole("button", { name: "Удалить «Пад тай»" }))
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Отменить" })).toBeInTheDocument(),
    )

    fireEvent.click(screen.getByRole("button", { name: "Отменить" }))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Не удалось восстановить желание. Изменения не сохранены.",
    )
    expect(screen.queryByText("Пад тай")).not.toBeInTheDocument()
    expect(screen.queryByText("Удалено")).not.toBeInTheDocument()
  })
})

describe("App: удаление последней записи и сброс фильтра", () => {
  it("удаление последней записи сбрасывает фильтр, а отмена возвращает интерфейс", async () => {
    renderCatalog({
      load: readyLoad([makeWish({ id: "w1", title: "Пад тай", category: "food" })]),
    })

    await screen.findByText("Пад тай")

    fireEvent.click(screen.getByRole("button", { name: "Еда" }))
    expect(screen.getByRole("button", { name: "Еда" })).toHaveAttribute(
      "aria-pressed",
      "true",
    )

    fireEvent.click(screen.getByRole("button", { name: "Удалить «Пад тай»" }))

    await waitFor(() =>
      expect(screen.getByText("Пока пусто")).toBeInTheDocument(),
    )
    expect(screen.getByText("Добавьте первое желание")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Все" })).not.toBeInTheDocument()
    expect(document.querySelector(".fab")).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: "Отменить" }))

    expect(
      await screen.findByRole("heading", { level: 2, name: "Пад тай" }),
    ).toBeInTheDocument()
    // Фильтр сброшен на «Все», а не остался на «Еда».
    expect(screen.getByRole("button", { name: "Все" })).toHaveAttribute(
      "aria-pressed",
      "true",
    )
    expect(screen.getByRole("button", { name: "Еда" })).toHaveAttribute(
      "aria-pressed",
      "false",
    )
    expect(document.querySelector(".fab")).not.toBeNull()
    expect(screen.queryByText("Пока пусто")).not.toBeInTheDocument()
  })

  it("если в категории остались записи, фильтр сохраняется", async () => {
    renderCatalog({
      load: readyLoad([
        makeWish({ id: "w1", title: "Пад тай", category: "food" }),
        makeWish({ id: "w2", title: "Суши", category: "food" }),
      ]),
    })

    await screen.findByText("Пад тай")

    fireEvent.click(screen.getByRole("button", { name: "Еда" }))
    fireEvent.click(screen.getByRole("button", { name: "Удалить «Пад тай»" }))

    await waitFor(() =>
      expect(screen.queryByText("Пад тай")).not.toBeInTheDocument(),
    )
    expect(screen.getByRole("button", { name: "Еда" })).toHaveAttribute(
      "aria-pressed",
      "true",
    )
    expect(screen.getByText("Суши")).toBeInTheDocument()
  })

  it("если категория опустела, фильтр переключается на «Все»", async () => {
    renderCatalog({
      load: readyLoad([
        makeWish({ id: "w1", title: "Пад тай", category: "food" }),
        makeWish({ id: "w2", title: "Дюна", category: "movies" }),
      ]),
    })

    await screen.findByText("Пад тай")

    fireEvent.click(screen.getByRole("button", { name: "Еда" }))
    fireEvent.click(screen.getByRole("button", { name: "Удалить «Пад тай»" }))

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Все" })).toHaveAttribute(
        "aria-pressed",
        "true",
      ),
    )
    expect(screen.getByText("Дюна")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Добавить желание" }),
    ).toBeInTheDocument()
  })
})
