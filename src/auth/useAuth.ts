import { useCallback, useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { normalizeEmail } from './identity'
import { authErrorMessage } from './messages'

export type AuthStatus =
  | 'loading'
  | 'signed-out'
  | 'signed-in'
  | 'unconfigured'

export type Auth = {
  status: AuthStatus
  user: User | null
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

/**
 * Технические подробности ошибки — только в консоль dev-сборки,
 * чтобы по «Не удалось выполнить запрос» можно было понять причину.
 */
function logAuthError(scope: string, error: unknown): void {
  if (import.meta.env.DEV) {
    console.error(`[hochu] ${scope}`, error)
  }
}

/**
 * Состояние реального входа Supabase.
 *
 * Сессию хранит и обновляет supabase-js. Пока идёт первичное чтение сессии,
 * статус — `loading`: это не даёт экрану мигнуть «гость → вошёл».
 */
export function useAuth(): Auth {
  const [user, setUser] = useState<User | null>(null)
  const [status, setStatus] = useState<AuthStatus>(
    isSupabaseConfigured ? 'loading' : 'unconfigured',
  )

  useEffect(() => {
    if (supabase === null) {
      return
    }

    let active = true

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) {
        return
      }

      if (error) {
        console.warn('[hochu] Не удалось прочитать сессию.', error)
        setUser(null)
        setStatus('signed-out')
        return
      }

      setUser(data.session?.user ?? null)
      setStatus(data.session ? 'signed-in' : 'signed-out')
    })

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) {
        return
      }

      setUser(session?.user ?? null)
      setStatus(session ? 'signed-in' : 'signed-out')
    })

    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    if (supabase === null) {
      throw new Error('Подключение к Supabase не настроено.')
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizeEmail(email),
      password,
    })

    if (error) {
      logAuthError('signInWithPassword', error)
      throw new Error(authErrorMessage(error))
    }

    if (data.user) {
      setUser(data.user)
      setStatus('signed-in')
    }
  }, [])

  const signOut = useCallback(async () => {
    if (supabase === null) {
      return
    }

    const { error } = await supabase.auth.signOut()

    if (error) {
      logAuthError('signOut', error)
      throw new Error(authErrorMessage(error))
    }

    setUser(null)
    setStatus('signed-out')
  }, [])

  return { status, user, signIn, signOut }
}
