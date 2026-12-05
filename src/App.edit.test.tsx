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

function renderCatalog(options: FakeWishRepositoryOptions = {}) {
  const repository = createFakeWishRepository(options)
  const load = options.load ?? readyLoad([])

  state.auth.status = "signed-in"
  state.auth.user = makeUser({ id: "user-1" })
  state.openCloudCatalog.mockResolvedValue({ repository, load })

  render(<App />)

  return repository
}

async function openEditor(title: string) {
  fireEvent.click(
    screen.getByRole("button", { name: `Редактировать «${title}»` }),
  )

  return screen.getByRole("dialog")
}

beforeEach(() => {
  state.auth.status = "signed-in"
  state.auth.user = makeUser({ id: "user-1" })
  state.openCloudCatalog.mockReset()
})

describe("App: редактирование желания", () => {
  it("форма открывается с заполненными полями и заголовком «Редактировать желание»", async () => {
    renderCatalog({
      load: readyLoad([
        makeWish({
          id: "w1",
          title: "Пад тай",
          category: "food",
          url: "https://example.com/menu",
        }),
      ]),
    })

    await screen.findByText("Пад тай")
    const dialog = await openEditor("Пад тай")

    expect(
      within(dialog).getByRole("heading", { name: "Редактировать желание" }),
    ).toBeInTheDocument()
    expect(within(dialog).getByLabelText("Название желания")).toHaveValue(
      "Пад тай",
    )
    expect(within(dialog).getByRole("button", { name: "Еда" })).toHaveAttribute(
      "aria-pressed",
      "true",
    )
    expect(within(dialog).getByLabelText("Ссылка")).toHaveValue(
      "https://example.com/menu",
    )
    expect(
      within(dialog).getByRole("button", { name: "Сохранить" }),
    ).toBeInTheDocument()
  })

  it("«Сохранить» отправляет изменения и обновляет карточку", async () => {
    const repository = renderCatalog({
      load: readyLoad([makeWish({ id: "w1", title: "Пад тай" })]),
    })

    await screen.findByText("Пад тай")
    const dialog = await openEditor("Пад тай")

    fireEvent.change(within(dialog).getByLabelText("Название желания"), {
      target: { value: "  Том ям  " },
    })
    fireEvent.click(within(dialog).getByRole("button", { name: "Сохранить" }))

    await waitFor(() =>
      expect(repository.update).toHaveBeenCalledWith("w1", {
        title: "Том ям",
        category: "food",
        url: null,
      }),
    )
    expect(
      await screen.findByRole("heading", { level: 2, name: "Том ям" }),
    ).toBeInTheDocument()
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("ссылка сохраняется, а очищенное поле отправляет url: null", async () => {
    const repository = renderCatalog({
      load: readyLoad([makeWish({ id: "w1", title: "Пад тай" })]),
    })

    await screen.findByText("Пад тай")
    const first = await openEditor("Пад тай")

    fireEvent.change(within(first).getByLabelText("Ссылка"), {
      target: { value: " https://example.com " },
    })
    fireEvent.click(within(first).getByRole("button", { name: "Сохранить" }))

    await waitFor(() =>
      expect(repository.update).toHaveBeenLastCalledWith("w1", {
        title: "Пад тай",
        category: "food",
        url: "https://example.com",
      }),
    )
    expect(
      await screen.findByRole("link", { name: "example.com" }),
    ).toBeInTheDocument()

    const second = await openEditor("Пад тай")
    fireEvent.change(within(second).getByLabelText("Ссылка"), {
      target: { value: "" },
    })
    fireEvent.click(within(second).getByRole("button", { name: "Сохранить" }))

    await waitFor(() =>
      expect(repository.update).toHaveBeenLastCalledWith("w1", {
        title: "Пад тай",
        category: "food",
        url: null,
      }),
    )
    await waitFor(() =>
      expect(screen.queryByRole("link")).not.toBeInTheDocument(),
    )
  })

  it("ошибка сохранения оставляет форму открытой и старые данные", async () => {
    const repository = renderCatalog({
      load: readyLoad([makeWish({ id: "w1", title: "Пад тай" })]),
      fail: { update: "Не удалось сохранить изменения." },
    })

    await screen.findByText("Пад тай")
    const dialog = await openEditor("Пад тай")

    fireEvent.change(within(dialog).getByLabelText("Название желания"), {
      target: { value: "Том ям" },
    })
    fireEvent.click(within(dialog).getByRole("button", { name: "Сохранить" }))

    expect(
      await within(dialog).findByText(
        "Не удалось сохранить. Проверьте доступ к хранилищу и попробуйте ещё раз.",
      ),
    ).toBeInTheDocument()
    expect(repository.update).toHaveBeenCalledTimes(1)
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { level: 2, name: "Пад тай" }),
    ).toBeInTheDocument()
  })

  it("«Отмена» закрывает форму без запроса к репозиторию", async () => {
    const repository = renderCatalog({
      load: readyLoad([makeWish({ id: "w1", title: "Пад тай" })]),
    })

    await screen.findByText("Пад тай")
    const dialog = await openEditor("Пад тай")

    fireEvent.click(within(dialog).getByRole("button", { name: "Отмена" }))

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(repository.update).not.toHaveBeenCalled()
    expect(
      screen.getByRole("heading", { level: 2, name: "Пад тай" }),
    ).toBeInTheDocument()
  })
})
