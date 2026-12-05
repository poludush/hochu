import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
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

/** Счётчик в шапке разбит на элементы, поэтому читаем текст целиком. */
function headerCount(): string {
  const node = document.querySelector(".app-header__count")
  return node?.textContent?.replace(/\s+/g, " ").trim() ?? ""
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

describe("App: каталог", () => {
  it("пока каталог грузится, показывает скелетон и не показывает «Пока пусто»", () => {
    state.openCloudCatalog.mockReturnValue(new Promise(() => {}))

    render(<App />)

    expect(screen.getByRole("main")).toHaveAttribute("aria-busy", "true")
    expect(document.querySelector(".skeleton-list")).not.toBeNull()
    expect(screen.queryByText("Пока пусто")).not.toBeInTheDocument()
  })

  it("пустой каталог показывает приглашение добавить первое желание", async () => {
    renderCatalog()

    expect(await screen.findByText("Пока пусто")).toBeInTheDocument()
    expect(screen.getByText("Добавьте первое желание")).toBeInTheDocument()
    expect(headerCount()).toBe("0 желаний")
    expect(
      screen.getByRole("button", { name: "Добавить желание" }),
    ).toBeInTheDocument()
  })

  it("ошибка чтения показывает экран ошибки, а «Повторить» перезагружает каталог", async () => {
    const repository = renderCatalog({
      load: {
        status: "read-error",
        reason: "network",
        raw: null,
        message: "Нет связи с сервером. Проверьте подключение и попробуйте снова.",
      },
      retry: readyLoad([makeWish({ id: "wish-1", title: "Пад тай" })]),
    })

    expect(
      await screen.findByRole("heading", {
        name: "Не удалось загрузить желания",
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        "Нет связи с сервером. Проверьте подключение и попробуйте снова.",
      ),
    ).toBeInTheDocument()
    expect(screen.getByText("—")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Повторить" }))

    expect(await screen.findByText("Пад тай")).toBeInTheDocument()
    expect(repository.retry).toHaveBeenCalledTimes(1)
    expect(
      screen.queryByRole("heading", { name: "Не удалось загрузить желания" }),
    ).not.toBeInTheDocument()
  })

  it("сортирует: сначала «хочу», внутри — новые выше старых", async () => {
    renderCatalog({
      load: readyLoad([
        makeWish({
          id: "want-old",
          title: "Старое желание",
          status: "want",
          createdAt: "2026-11-01T10:00:00.000Z",
        }),
        makeWish({
          id: "tried-new",
          title: "Попробованное",
          status: "tried",
          createdAt: "2026-11-29T10:00:00.000Z",
        }),
        makeWish({
          id: "want-new",
          title: "Новое желание",
          status: "want",
          createdAt: "2026-11-15T10:00:00.000Z",
        }),
      ]),
    })

    await screen.findByText("Новое желание")

    const order = screen
      .getAllByRole("listitem")
      .map((item) => item.getAttribute("data-wish-id"))

    expect(order).toEqual(["want-new", "want-old", "tried-new"])
  })

  it("считает категории и показывает пустую категорию отдельным текстом", async () => {
    renderCatalog({
      load: readyLoad([
        makeWish({ id: "w1", title: "Пад тай", category: "food" }),
        makeWish({ id: "w2", title: "Суши", category: "food" }),
        makeWish({ id: "w3", title: "Дюна", category: "movies" }),
      ]),
    })

    await screen.findByText("Пад тай")

    expect(headerCount()).toBe("3 желания")
    expect(screen.getByRole("button", { name: "Все" })).toHaveTextContent("3")
    expect(screen.getByRole("button", { name: "Еда" })).toHaveTextContent("2")
    expect(screen.getByRole("button", { name: "Фильмы" })).toHaveTextContent(
      "1",
    )
    expect(screen.getByRole("button", { name: "Книги" })).toHaveTextContent("0")

    fireEvent.click(screen.getByRole("button", { name: "Книги" }))

    expect(
      screen.getByText("В категории «Книги» пока ничего нет"),
    ).toBeInTheDocument()
  })

  it("добавляет желание через форму и объявляет результат", async () => {
    const repository = renderCatalog({
      load: readyLoad([makeWish({ id: "w1", title: "Суши" })]),
    })

    await screen.findByText("Суши")

    fireEvent.click(screen.getByRole("button", { name: "Добавить желание" }))

    const dialog = screen.getByRole("dialog")

    fireEvent.change(within(dialog).getByLabelText("Название желания"), {
      target: { value: "  Пад тай  " },
    })
    fireEvent.click(within(dialog).getByRole("button", { name: "Еда" }))
    fireEvent.click(within(dialog).getByRole("button", { name: "Добавить" }))

    await waitFor(() =>
      expect(repository.add).toHaveBeenCalledWith({
        title: "Пад тай",
        category: "food",
        url: undefined,
      }),
    )
    expect(
      await screen.findByRole("heading", { level: 2, name: "Пад тай" }),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Добавлено: Пад тай, Еда",
      ),
    )
  })

  it("удаление показывает «Отменить», а отмена возвращает желание", async () => {
    const wish = makeWish({ id: "w1", title: "Пад тай" })
    const repository = renderCatalog({ load: readyLoad([wish]) })

    await screen.findByText("Пад тай")

    fireEvent.click(screen.getByRole("button", { name: "Удалить «Пад тай»" }))

    await waitFor(() => expect(repository.remove).toHaveBeenCalledWith("w1"))
    expect(screen.getByText("Удалено")).toBeInTheDocument()
    expect(screen.getByText("Пока пусто")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Отменить" }))

    await waitFor(() =>
      expect(repository.restore).toHaveBeenCalledWith(
        expect.objectContaining({ id: "w1", title: "Пад тай" }),
      ),
    )
    expect(await screen.findByText("Пад тай")).toBeInTheDocument()
    expect(screen.queryByText("Удалено")).not.toBeInTheDocument()
  })

  it("ошибка смены статуса показывается баннером и не меняет карточку", async () => {
    renderCatalog({
      load: readyLoad([makeWish({ id: "w1", title: "Пад тай" })]),
      fail: { setStatus: "Не удалось сохранить статус. Попробуйте ещё раз." },
    })

    await screen.findByText("Пад тай")

    fireEvent.click(
      screen.getByRole("button", {
        name: "Отметить «Пад тай» как попробованное",
      }),
    )

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Не удалось сохранить статус. Попробуйте ещё раз.",
    )
    expect(screen.queryByText("Попробовано")).not.toBeInTheDocument()
    expect(
      screen.getByRole("button", {
        name: "Отметить «Пад тай» как попробованное",
      }),
    ).toBeInTheDocument()
  })

  it("разрешает одинаковые названия и показывает обе карточки", async () => {
    renderCatalog({
      load: readyLoad([
        makeWish({
          id: "w1",
          title: "Пад тай",
          createdAt: "2026-11-29T10:00:00.000Z",
        }),
        makeWish({
          id: "w2",
          title: "Пад тай",
          category: "movies",
          createdAt: "2026-11-29T11:00:00.000Z",
        }),
      ]),
    })

    const headings = await screen.findAllByRole("heading", {
      level: 2,
      name: "Пад тай",
    })

    expect(headings).toHaveLength(2)

    const ids = Array.from(
      document.querySelectorAll<HTMLElement>("[data-wish-id]"),
    ).map((node) => node.dataset.wishId)

    expect(ids).toHaveLength(2)
    expect(new Set(ids).size).toBe(2)
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })
})
