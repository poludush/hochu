/**
 * Сессия демо-входа в памяти — для режима ?demo=1.
 *
 * Мок по-прежнему не пишет в пользовательский localStorage:
 * после перезагрузки снова гость, сессия не сохраняется.
 */

import type { AuthStore, MockSession } from './authStore'

export function createMemoryAuthStore(): AuthStore {
  let session: MockSession | null = null

  return {
    read() {
      return session
    },

    save(next) {
      session = next
    },

    clear() {
      session = null
    },
  }
}
