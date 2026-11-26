import { CATEGORIES, type CategoryId, type Status, type Wish } from '../types'

export const STORAGE_KEY = 'hochu.wishes.v1'
export const BACKUP_KEY = 'hochu.wishes.v1.backup'

export type StorageKind = 'local' | 'cloud' | 'unavailable'
export type ReadErrorReason =
  | 'corrupt'
  | 'unsupported-version'
  | 'network'
  | 'session'
  | 'server'

export type ReadError = {
  status: 'read-error'
  reason: ReadErrorReason
  raw: string | null
  message?: string
}

export type CatalogLoad =
  | { status: 'ready'; items: Wish[]; storage: StorageKind }
  | ReadError

export interface WishRepository {
  load(): Promise<CatalogLoad>
  retry(): Promise<CatalogLoad>
  add(input: { title: string; category: CategoryId; url?: string }): Promise<Wish>
  remove(id: string): Promise<void>
  restore(wish: Wish): Promise<void>
  setStatus(id: string, status: Status): Promise<void>
  update(id: string, patch: { title?: string; category?: CategoryId; url?: string | null }): Promise<void>
  getRawData(): string | null
  hasBackup(): boolean
  resetToEmpty(): Promise<void>
}

export class StorageWriteError extends Error {
  constructor(message = 'Не удалось сохранить изменения.') {
    super(message)
    this.name = 'StorageWriteError'
  }
}

export class StorageBackupError extends Error {
  constructor(message = 'Не удалось создать резервную копию.') {
    super(message)
    this.name = 'StorageBackupError'
  }
}

export class StorageResetError extends Error {
  constructor(message = 'Не удалось создать новый каталог.') {
    super(message)
    this.name = 'StorageResetError'
  }
}

type StoredCatalog = {
  version: 1
  items: Wish[]
}

type ParseResult =
  | { ok: true; items: Wish[] }
  | { ok: false; reason: ReadErrorReason }

export function makeWishId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  return `wish-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isCategoryId(value: unknown): value is CategoryId {
  return CATEGORIES.some((category) => category.id === value)
}

function isWish(value: unknown): value is Wish {
  if (!isRecord(value)) {
    return false
  }

  return (
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.title === 'string' &&
    value.title.trim().length > 0 &&
    value.title.length <= 120 &&
    isCategoryId(value.category) &&
    (value.status === 'want' || value.status === 'tried') &&
    typeof value.createdAt === 'string'
  )
}

function parseStored(raw: string): ParseResult {
  let data: unknown

  try {
    data = JSON.parse(raw)
  } catch {
    return { ok: false, reason: 'corrupt' }
  }

  if (!isRecord(data) || !Array.isArray(data.items)) {
    return { ok: false, reason: 'corrupt' }
  }

  if (data.version !== 1) {
    return { ok: false, reason: 'unsupported-version' }
  }

  if (!data.items.every(isWish)) {
    return { ok: false, reason: 'corrupt' }
  }

  return { ok: true, items: data.items }
}

function serialize(items: Wish[]): string {
  const catalog: StoredCatalog = { version: 1, items }
  return JSON.stringify(catalog)
}

function copyItems(items: Wish[]): Wish[] {
  return items.map((item) => ({ ...item }))
}

function getStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export type LocalCatalogSnapshot =
  | { status: 'empty' }
  | { status: 'unavailable' }
  | { status: 'ready'; items: Wish[]; raw: string }
  | { status: 'invalid'; reason: ReadErrorReason; raw: string }

/**
 * Чтение локального каталога для переноса в аккаунт.
 *
 * Ключ `hochu.wishes.v1` при этом не изменяется и не удаляется: после
 * переноса он остаётся аварийной копией на устройстве.
 */
export function readLocalCatalogSnapshot(): LocalCatalogSnapshot {
  const storage = getStorage()

  if (storage === null) {
    return { status: 'unavailable' }
  }

  let raw: string | null

  try {
    raw = storage.getItem(STORAGE_KEY)
  } catch {
    return { status: 'unavailable' }
  }

  if (raw === null) {
    return { status: 'empty' }
  }

  const parsed = parseStored(raw)

  if (!parsed.ok) {
    return { status: 'invalid', reason: parsed.reason, raw }
  }

  return { status: 'ready', items: copyItems(parsed.items), raw }
}

export function createLocalWishRepository(): WishRepository {
  let storageKind: StorageKind = 'local'
  let readError: ReadError | null = null
  let items: Wish[] = []

  function readFromStorage(): CatalogLoad {
    const storage = getStorage()

    if (storage === null) {
      storageKind = 'unavailable'
      readError = null
      items = []
      console.warn(
        '[hochu] localStorage недоступен: работаем в памяти текущей сессии.',
      )
      return { status: 'ready', items: [], storage: 'unavailable' }
    }

    let raw: string | null

    try {
      raw = storage.getItem(STORAGE_KEY)
    } catch (error) {
      storageKind = 'unavailable'
      readError = null
      items = []
      console.warn(
        '[hochu] Не удалось получить доступ к localStorage: работаем в памяти.',
        error,
      )
      return { status: 'ready', items: [], storage: 'unavailable' }
    }

    if (raw === null) {
      storageKind = 'local'
      readError = null
      items = []
      return { status: 'ready', items: [], storage: 'local' }
    }

    const parsed = parseStored(raw)

    if (!parsed.ok) {
      storageKind = 'local'
      items = []
      readError = {
        status: 'read-error',
        reason: parsed.reason,
        raw,
      }
      console.warn(
        '[hochu] Сохранённые данные не читаются. Автоматическая перезапись отключена.',
      )
      return readError
    }

    storageKind = 'local'
    readError = null
    items = copyItems(parsed.items)
    return { status: 'ready', items: copyItems(items), storage: 'local' }
  }

  function persist(nextItems: Wish[]): void {
    if (readError !== null) {
      throw new StorageWriteError(
        'Сохранённые данные не прочитаны. Запись заблокирована.',
      )
    }

    if (storageKind === 'unavailable') {
      return
    }

    const storage = getStorage()

    if (storage === null) {
      throw new StorageWriteError()
    }

    try {
      storage.setItem(STORAGE_KEY, serialize(nextItems))
    } catch (error) {
      console.warn('[hochu] Не удалось сохранить изменения.', error)
      throw new StorageWriteError()
    }
  }

  function readRawData(): string | null {
    if (readError !== null) {
      return readError.raw
    }

    const storage = getStorage()

    if (storage === null) {
      return null
    }

    try {
      return storage.getItem(STORAGE_KEY)
    } catch {
      return null
    }
  }

  return {
    async load() {
      return readFromStorage()
    },

    async retry() {
      return readFromStorage()
    },

    async add(input) {
      const title = input.title.trim().slice(0, 120)

      if (title.length === 0) {
        throw new Error('Название не может быть пустым.')
      }

      const url = input.url?.trim() ?? ''

      if (url !== '' && !/^https?:\/\//i.test(url)) {
        throw new Error('Ссылка должна начинаться с http:// или https://')
      }

      const wish: Wish = {
        id: makeWishId(),
        title,
        category: input.category,
        status: 'want',
        createdAt: new Date().toISOString(),
        ...(url === '' ? {} : { url }),
      }
      const next = [wish, ...items]

      persist(next)
      items = next

      return wish
    },

    async update(id, patch) {
      const next = items.map((wish) => {
        if (wish.id !== id) return wish
        const updated: Wish = { ...wish }
        if (patch.title !== undefined) {
          const trimmed = patch.title.trim().slice(0, 120)
          if (trimmed.length === 0) throw new Error('Название не может быть пустым.')
          updated.title = trimmed
        }
        if (patch.category !== undefined) updated.category = patch.category
        if (patch.url !== undefined) {
          const url = patch.url === null ? '' : patch.url.trim()
          if (url !== '' && !/^https?:\/\//i.test(url)) {
            throw new Error('Ссылка должна начинаться с http:// или https://')
          }
          if (url === '') {
            delete updated.url
          } else {
            updated.url = url
          }
        }
        return updated
      })

      persist(next)
      items = next
    },

    async remove(id) {
      const next = items.filter((wish) => wish.id !== id)

      persist(next)
      items = next
    },

    async restore(wish) {
      const next = [wish, ...items.filter((item) => item.id !== wish.id)]

      persist(next)
      items = next
    },

    async setStatus(id, status) {
      const next = items.map((wish) =>
        wish.id === id ? { ...wish, status } : wish,
      )

      persist(next)
      items = next
    },

    getRawData() {
      return readRawData()
    },

    hasBackup() {
      const storage = getStorage()

      if (storage === null) {
        return false
      }

      try {
        return storage.getItem(BACKUP_KEY) !== null
      } catch {
        return false
      }
    },

    async resetToEmpty() {
      const storage = getStorage()

      if (storage === null) {
        throw new StorageResetError(
          'Хранилище недоступно: резервную копию и новый каталог создать нельзя.',
        )
      }

      const raw = readRawData()

      if (raw === null) {
        throw new StorageResetError(
          'Нет исходной строки для резервной копии. Сброс не выполнен.',
        )
      }

      try {
        storage.setItem(BACKUP_KEY, raw)
      } catch (error) {
        console.warn('[hochu] Не удалось создать резервную копию.', error)
        throw new StorageBackupError(
          'Не удалось создать резервную копию. Сброс не выполнен.',
        )
      }

      try {
        storage.setItem(STORAGE_KEY, serialize([]))
      } catch (error) {
        console.warn('[hochu] Не удалось записать пустой каталог.', error)
        throw new StorageResetError(
          'Резервная копия создана, но пустой каталог сохранить не удалось.',
        )
      }

      storageKind = 'local'
      readError = null
      items = []
    },
  }
}
