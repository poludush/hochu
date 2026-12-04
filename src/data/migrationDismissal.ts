/**
 * Отложенный перенос локальных желаний.
 *
 * «Не сейчас» запоминается на устройстве, чтобы обновление страницы
 * не показывало один и тот же лист снова. Отметка привязана к `user.id`
 * и сбрасывается при выходе из аккаунта: при следующем входе вопрос
 * появится опять.
 *
 * Ключ `hochu.wishes.v1` при этом не трогается — локальная копия
 * остаётся аварийной.
 */
export const MIGRATION_DISMISSED_KEY = 'hochu.migration.dismissed.v1'

type StoredDismissal = {
  userId: string
}

function getStorage(): Storage | null {
  try {
    return window.localStorage ?? null
  } catch {
    return null
  }
}

export function isMigrationDismissed(userId: string): boolean {
  const storage = getStorage()

  if (storage === null) {
    return false
  }

  let raw: string | null

  try {
    raw = storage.getItem(MIGRATION_DISMISSED_KEY)
  } catch {
    return false
  }

  if (raw === null) {
    return false
  }

  try {
    const parsed: unknown = JSON.parse(raw)

    return (
      typeof parsed === 'object' &&
      parsed !== null &&
      (parsed as StoredDismissal).userId === userId
    )
  } catch {
    return false
  }
}

export function dismissMigration(userId: string): void {
  const storage = getStorage()

  if (storage === null) {
    return
  }

  try {
    storage.setItem(
      MIGRATION_DISMISSED_KEY,
      JSON.stringify({ userId } satisfies StoredDismissal),
    )
  } catch {
    // Хранилище может быть переполнено или недоступно: отказ не критичен.
  }
}

export function clearMigrationDismissal(): void {
  const storage = getStorage()

  if (storage === null) {
    return
  }

  try {
    storage.removeItem(MIGRATION_DISMISSED_KEY)
  } catch {
    // Ничего не делаем: отметка всё равно перезапишется при следующем отказе.
  }
}
