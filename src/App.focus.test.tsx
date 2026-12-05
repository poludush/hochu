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

function setReducedMotion(matches: boolean) {
  vi.spyOn(window, "matchMedia").mockReturnValue({
    matches,
    media: "(prefers-reduced-motion: reduce)",
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  } as MediaQueryList)
}

async function addWish(title: string, category = "Еда") {
  fireEvent.click(screen.getByRole("button", { name: "Добавить желание" }))

  const dialog = screen.getByRole("dialog")

  fireEvent.change(within(dialog).getByLabelText("Название желания"), {
    target: { value: title },
  })
  fireEvent.click(within(dialog).getByRole("button", { name: category }))
  fireEvent.click(within(dialog).getByRole("button", { name: "Добавить" }))
}

beforeEach(() => {
  state.auth.status = "signed-in"
  state.auth.user = makeUser({ id: "user-1" })
  state.openCloudCatalog.mockReset()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("App: фокус после действий", () => {
  it("после добавления фокус на действии новой карточки", async () => {
    renderCatalog({ load: readyLoad([makeWish({ id: "w1", title: "Суши" })]) })

    await screen.findByText("Суши")
    await addWish("Пад тай")

    const action = await screen.findByRole("button", {
      name: "Отметить «Пад тай» как попробованное",
    })

    await waitFor(() => expect(document.activeElement).toBe(action))
  })

  it("после закрытия формы фокус возвращается на FAB", async () => {
    renderCatalog({ load: readyLoad([makeWish({ id: "w1", title: "Суши" })]) })

    await screen.findByText("Суши")

    const fab = screen.getByRole("button", { name: "Добавить желание" })
    fireEvent.click(fab)
    fireEvent.click(screen.getByRole("button", { name: "Отмена" }))

    await waitFor(() => expect(document.activeElement).toBe(fab))
  })

  it("после закрытия формы из пустого каталога фокус на кнопке пустого состояния", async () => {
    renderCatalog()

    const emptyAdd = await screen.findByRole("button", {
      name: "Добавить желание",
    })
    fireEvent.click(emptyAdd)
    fireEvent.click(screen.getByRole("button", { name: "Отмена" }))

    await waitFor(() => expect(document.activeElement).toBe(emptyAdd))
  })

  it("после удаления фокус на действии следующей карточки", async () => {
    renderCatalog({
      load: readyLoad([
        makeWish({ id: "w1", title: "Пад тай" }),
        makeWish({ id: "w2", title: "Суши" }),
      ]),
    })

    await screen.findByText("Пад тай")

    fireEvent.click(screen.getByRole("button", { name: "Удалить «Пад тай»" }))

    const next = screen.getByRole("button", {
      name: "Отметить «Суши» как попробованное",
    })

    await waitFor(() => expect(document.activeElement).toBe(next))
  })

  it("после удаления последней карточки фокус на кнопке добавления", async () => {
    renderCatalog({ load: readyLoad([makeWish({ id: "w1", title: "Пад тай" })]) })

    await screen.findByText("Пад тай")

    fireEvent.click(screen.getByRole("button", { name: "Удалить «Пад тай»" }))

    // Ждём именно кнопку пустого состояния: FAB с тем же именем существует
    // всегда, поэтому findByRole вернул бы его раньше времени.
    await screen.findByText("Пока пусто")

    const emptyAdd = document.querySelector<HTMLButtonElement>(
      ".empty-state .button",
    )

    expect(emptyAdd).not.toBeNull()
    await waitFor(() => expect(document.activeElement).toBe(emptyAdd))
  })
})

describe("App: объявления и reduced motion", () => {
  it("после отмены удаления объявляет восстановление", async () => {
    renderCatalog({ load: readyLoad([makeWish({ id: "w1", title: "Пад тай" })]) })

    await screen.findByText("Пад тай")

    fireEvent.click(screen.getByRole("button", { name: "Удалить «Пад тай»" }))
    await screen.findByRole("button", { name: "Отменить" })
    fireEvent.click(screen.getByRole("button", { name: "Отменить" }))

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Восстановлено: Пад тай",
      ),
    )
  })

  it("при prefers-reduced-motion скролл к карточке без анимации", async () => {
    setReducedMotion(true)
    const scroll = vi
      .spyOn(Element.prototype, "scrollIntoView")
      .mockImplementation(() => {})

    renderCatalog({ load: readyLoad([makeWish({ id: "w1", title: "Суши" })]) })

    await screen.findByText("Суши")
    await addWish("Пад тай")

    await waitFor(() =>
      expect(scroll).toHaveBeenCalledWith({
        block: "nearest",
        behavior: "auto",
      }),
    )
  })

  it("без настройки reduced motion скролл плавный", async () => {
    setReducedMotion(false)
    const scroll = vi
      .spyOn(Element.prototype, "scrollIntoView")
      .mockImplementation(() => {})

    renderCatalog({ load: readyLoad([makeWish({ id: "w1", title: "Суши" })]) })

    await screen.findByText("Суши")
    await addWish("Пад тай")

    await waitFor(() =>
      expect(scroll).toHaveBeenCalledWith({
        block: "nearest",
        behavior: "smooth",
      }),
    )
  })
})
