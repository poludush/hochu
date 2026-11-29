import { vi } from "vitest"
import type { CategoryId, Wish } from "../types"
import type { CatalogLoad, WishRepository } from "../data/wishRepository"

type AddInput = { title: string; category: CategoryId; url?: string }

export type FakeRepositoryFailure =
  | "add"
  | "remove"
  | "restore"
  | "setStatus"
  | "update"

export type FakeWishRepositoryOptions = {
  load?: CatalogLoad
  retry?: CatalogLoad
  add?: (input: AddInput) => Wish
  fail?: Partial<Record<FakeRepositoryFailure, string>>
}

const EMPTY_LOAD: CatalogLoad = { status: "ready", items: [], storage: "cloud" }

/**
 * Двойник репозитория для тестов App.
 *
 * Все методы — `vi.fn`, поэтому тест может и задать ответ, и проверить,
 * с какими аргументами вызвали запись. Сети нет.
 */
export function createFakeWishRepository(
  options: FakeWishRepositoryOptions = {},
) {
  const loadResult = options.load ?? EMPTY_LOAD
  const retryResult = options.retry ?? loadResult
  const fail = options.fail ?? {}

  const addResult =
    options.add ??
    ((input: AddInput): Wish => ({
      id: "wish-new",
      title: input.title,
      category: input.category,
      status: "want",
      createdAt: "2026-11-29T12:00:00.000Z",
      ...(input.url === undefined ? {} : { url: input.url }),
    }))

  function guard(key: FakeRepositoryFailure) {
    const message = fail[key]

    if (message !== undefined) {
      throw new Error(message)
    }
  }

  return {
    load: vi.fn(async () => loadResult),
    retry: vi.fn(async () => retryResult),
    add: vi.fn(async (input: AddInput) => {
      guard("add")
      return addResult(input)
    }),
    remove: vi.fn(async () => {
      guard("remove")
    }),
    restore: vi.fn(async () => {
      guard("restore")
    }),
    setStatus: vi.fn(async () => {
      guard("setStatus")
    }),
    update: vi.fn(async () => {
      guard("update")
    }),
    getRawData: vi.fn(() => null),
    hasBackup: vi.fn(() => false),
    resetToEmpty: vi.fn(async () => {}),
  } satisfies WishRepository
}
