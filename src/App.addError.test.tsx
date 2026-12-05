import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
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
import { makeUser } from "./test/factories"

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

afterEach(() => {
  vi.restoreAllMocks()
})

describe("App: ошибка добавления", () => {
  it("ошибка добавления оставляет форму, значения и пустой каталог", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})

    const repository = renderCatalog({
      fail: { add: "Не удалось добавить желание. Изменения не сохранены." },
    })

    expect(await screen.findByText("Пока пусто")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Добавить желание" }))

    const dialog = screen.getByRole("dialog")
    fireEvent.change(within(dialog).getByLabelText("Название желания"), {
      target: { value: "Пад тай" },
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
      await within(dialog).findByText(
        "Не удалось сохранить. Проверьте доступ к хранилищу и попробуйте ещё раз.",
      ),
    ).toBeInTheDocument()

    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(
      within(dialog).getByLabelText("Название желания"),
    ).toHaveValue("Пад тай")
    expect(
      within(dialog).getByRole("button", { name: "Еда" }),
    ).toHaveAttribute("aria-pressed", "true")
    expect(
      within(dialog).getByRole("button", { name: "Добавить" }),
    ).toBeEnabled()

    expect(
      screen.queryByRole("heading", { level: 2, name: "Пад тай" }),
    ).not.toBeInTheDocument()
    expect(screen.getByText("Пока пусто")).toBeInTheDocument()
    expect(screen.getByRole("status")).toBeEmptyDOMElement()
  })
})
