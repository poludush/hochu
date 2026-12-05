import {
  act,
  fireEvent,
  render,
  screen,
} from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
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

async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })
}

beforeEach(() => {
  state.auth.status = "signed-in"
  state.auth.user = makeUser({ id: "user-1" })
  state.openCloudCatalog.mockReset()
})

describe("App: таймер undo", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it("тост «Удалено» исчезает через 5 секунд, restore не вызывается", async () => {
    const repository = renderCatalog({
      load: readyLoad([makeWish({ id: "w1", title: "Пад тай" })]),
    })

    await screen.findByText("Пад тай")

    vi.useFakeTimers()
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Удалить «Пад тай»" }))
    })

    expect(screen.getByText("Удалено")).toBeInTheDocument()

    await advance(4999)

    expect(screen.getByText("Удалено")).toBeInTheDocument()
    expect(repository.restore).not.toHaveBeenCalled()

    await advance(1)

    expect(screen.queryByText("Удалено")).not.toBeInTheDocument()
    expect(repository.restore).not.toHaveBeenCalled()
    expect(screen.getByText("Пока пусто")).toBeInTheDocument()
  })

  it("второе удаление заменяет undo: восстанавливается только последняя запись", async () => {
    const first = makeWish({ id: "w1", title: "Пад тай" })
    const second = makeWish({
      id: "w2",
      title: "Суши",
      createdAt: "2026-11-29T11:00:00.000Z",
    })

    const repository = renderCatalog({ load: readyLoad([first, second]) })

    await screen.findByText("Пад тай")

    vi.useFakeTimers()
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Удалить «Пад тай»" }))
    })
    expect(screen.getByText("Удалено")).toBeInTheDocument()

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Удалить «Суши»" }))
    })
    expect(repository.remove).toHaveBeenCalledTimes(2)

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Отменить" }))
    })

    expect(repository.restore).toHaveBeenCalledTimes(1)
    expect(repository.restore).toHaveBeenCalledWith(second)
    expect(screen.getByText("Суши")).toBeInTheDocument()
    expect(screen.queryByText("Пад тай")).not.toBeInTheDocument()
  })

  it("undo возвращает запись со всеми полями", async () => {
    const wish = makeWish({
      id: "w1",
      title: "Дюна",
      category: "movies",
      status: "tried",
      url: "https://example.com/dune",
      createdAt: "2026-11-01T09:00:00.000Z",
    })

    const repository = renderCatalog({ load: readyLoad([wish]) })

    await screen.findByText("Дюна")

    vi.useFakeTimers()
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Удалить «Дюна»" }))
    })
    expect(screen.getByText("Удалено")).toBeInTheDocument()

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Отменить" }))
    })

    expect(repository.restore).toHaveBeenCalledWith(wish)

    expect(
      screen.getByRole("heading", { level: 2, name: "Дюна" }),
    ).toBeInTheDocument()
    expect(screen.getByText("Попробовано")).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "example.com" }),
    ).toBeInTheDocument()
  })
})
