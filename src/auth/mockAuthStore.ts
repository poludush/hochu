/**
 * Сессия демо-входа в localStorage.
 *
 * Если хранилище недоступно или запись не удалась, сессия живёт в памяти
 * до перезагрузки — ровно как каталог желаний в этом случае.
 */

import {
  SESSION_KEY,
  openStorage,
  parseStoredSession,
  type AuthStore,
  type MockSession,
} from './authStore'

export function createLocalAuthStore(): AuthStore {
  let memorySession: MockSession | null = null

  return {
    read() {
      const storage = openStorage()

      if (storage === null) {
        return memorySession
      }

      let raw: string | null

      try {
        raw = storage.getItem(SESSION_KEY)
      } catch {
        return memorySession
      }

      if (raw === null) {
        return memorySession
      }

      const session = parseStoredSession(raw)

      if (session === null) {
        console.warn('[hochu] Демо-сессия повреждена, вход сброшен.')

        try {
          storage.removeItem(SESSION_KEY)
        } catch {
          // Ничего не делаем: сессии всё равно нет.
        }

        return null
      }

      return session
    },

    save(session) {
      memorySession = session

      const storage = openStorage()

      if (storage === null) {
        return
      }

      try {
        storage.setItem(SESSION_KEY, JSON.stringify(session))
      } catch (error) {
        console.warn(
          '[hochu] Не удалось сохранить демо-сессию: вход останется только до перезагрузки.',
          error,
        )
      }
    },

    clear() {
      memorySession = null

      const storage = openStorage()

      if (storage === null) {
        return
      }

      try {
        storage.removeItem(SESSION_KEY)
      } catch (error) {
        console.warn('[hochu] Не удалось удалить демо-сессию.', error)
      }
    },
  }
}
