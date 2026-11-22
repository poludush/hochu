/**
 * Состояние демо-входа для интерфейса.
 *
 * Сессия читается синхронно при первом рендере, поэтому после перезагрузки
 * нет мигания «гость → вошёл». Каталог желаний здесь не участвует.
 */

import { useCallback, useState } from 'react'
import type { AuthStore, MockSession } from './authStore'
import { createLocalAuthStore } from './mockAuthStore'
import { createMemoryAuthStore } from './memoryAuthStore'
import { createSessionFor, type MockGoogleAccount } from './mockAccounts'

function isDemoMode(): boolean {
  return new URLSearchParams(window.location.search).get('demo') === '1'
}

function createAuthStore(): AuthStore {
  return isDemoMode() ? createMemoryAuthStore() : createLocalAuthStore()
}

export type MockAuth = {
  session: MockSession | null
  signIn: (email: string) => Promise<MockSession>
  signInWithGoogle: (account: MockGoogleAccount) => Promise<MockSession>
  signOut: () => void
}

export function useMockAuth(): MockAuth {
  const [store] = useState<AuthStore>(createAuthStore)
  const [session, setSession] = useState<MockSession | null>(() => store.read())

  const signIn = useCallback(
    async (email: string) => {
      const next = createSessionFor(email)
      store.save(next)
      setSession(next)
      return next
    },
    [store],
  )

  const signInWithGoogle = useCallback(
    async (account: MockGoogleAccount) => {
      const next = createSessionFor(account.email)
      store.save(next)
      setSession(next)
      return next
    },
    [store],
  )

  const signOut = useCallback(() => {
    store.clear()
    setSession(null)
  }, [store])

  return { session, signIn, signInWithGoogle, signOut }
}
