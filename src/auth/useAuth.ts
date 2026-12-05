import { useCallback, useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase, isSupabaseConfigured, initialAuthLink } from '../lib/supabase'
import { normalizeEmail, normalizeName } from './identity'
import { buildEmailRedirect, clearAuthLink } from './links'
import { authErrorMessage, authLinkErrorMessage, AUTH_TEXT } from './messages'
import {
  clearRecoveryPending,
  isRecoveryPending,
  markRecoveryPending,
} from './recovery'

export type AuthStatus =
  | 'loading'
  | 'signed-out'
  | 'signed-in'
  | 'unconfigured'

/** Результат регистрации: сразу вошли или ждём подтверждения почты. */
export type SignUpResult = 'signed-in' | 'check-email'

export type Auth = {
  status: AuthStatus
  user: User | null
  /** Ошибка из ссылки в письме: устарела, уже использована и т. п. */
  linkError: string | null
  /** Пользователь пришёл по ссылке восстановления и ещё не задал пароль. */
  recovery: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (
    email: string,
    password: string,
    name?: string,
  ) => Promise<SignUpResult>
  resendConfirmation: (email: string) => Promise<void>
  requestPasswordReset: (email: string) => Promise<void>
  updatePassword: (password: string) => Promise<void>
  finishRecovery: () => void
  signOut: () => Promise<void>
  dismissLinkError: () => void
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

/** Supabase может сообщить о существующей почте ошибкой или пустым identities. */
function isExistingAccountError(error: { code?: string; message: string }) {
  const code = error.code ?? ''
  const lower = error.message.toLowerCase()

  return (
    code === 'user_already_exists' ||
    code === 'email_exists' ||
    lower.includes('already registered') ||
    lower.includes('already exists')
  )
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
  const [linkError, setLinkError] = useState<string | null>(() => {
    if (initialAuthLink == null || initialAuthLink.type !== 'error') {
      return null
    }

    return authLinkErrorMessage(initialAuthLink.errorCode)
  })
  const [recovery, setRecovery] = useState<boolean>(() =>
    isRecoveryPending(),
  )

  useEffect(() => {
    if (supabase === null) {
      return
    }

    let active = true

    void supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) {
          return
        }

        if (error) {
          console.warn('[hochu] Не удалось прочитать сессию.', error)

          if (initialAuthLink?.type === 'recovery') {
            setLinkError(AUTH_TEXT.linkFailed)
          }

          clearRecoveryPending()
          setRecovery(false)
          setUser(null)
          setStatus('signed-out')
          return
        }

        const sessionUser = data.session?.user ?? null

        if (sessionUser === null) {
          clearRecoveryPending()
          setRecovery(false)

          // Ссылка восстановления не дала сессию: показываем ошибку
          // на экране входа, а не пустой экран «Новый пароль».
          if (initialAuthLink?.type === 'recovery') {
            setLinkError(AUTH_TEXT.linkFailed)
          }
        } else if (initialAuthLink?.type === 'recovery') {
          markRecoveryPending()
          setRecovery(true)
        }

        setUser(sessionUser)
        setStatus(data.session ? 'signed-in' : 'signed-out')
      })
      .finally(() => {
        // Токены из письма больше не нужны: убираем их из адресной строки
        // после того, как supabase-js прочитал сессию.
        clearAuthLink()
      })

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) {
        return
      }

      if (event === 'PASSWORD_RECOVERY' && session?.user) {
        markRecoveryPending()
        setRecovery(true)
      }

      if (event === 'SIGNED_OUT' || session === null) {
        clearRecoveryPending()
        setRecovery(false)
      }

      setUser(session?.user ?? null)
      setStatus(session ? 'signed-in' : 'signed-out')
    })

    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  const dismissLinkError = useCallback(() => {
    setLinkError(null)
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
      clearRecoveryPending()
      setRecovery(false)
      setUser(data.user)
      setStatus('signed-in')
    }
  }, [])

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      name = '',
    ): Promise<SignUpResult> => {
      if (supabase === null) {
        throw new Error('Подключение к Supabase не настроено.')
      }

      const normalizedName = normalizeName(name)
      const { data, error } = await supabase.auth.signUp({
        email: normalizeEmail(email),
        password,
        options:
          normalizedName.length > 0
            ? {
                emailRedirectTo: buildEmailRedirect(),
                data: { name: normalizedName },
              }
            : { emailRedirectTo: buildEmailRedirect() },
      })

      if (error) {
        logAuthError('signUp', error)

        // Существующую почту не раскрываем: показываем тот же экран.
        if (isExistingAccountError(error)) {
          return 'check-email'
        }

        throw new Error(authErrorMessage(error, 'signup'))
      }

      if (data.session?.user) {
        clearRecoveryPending()
        setRecovery(false)
        setUser(data.session.user)
        setStatus('signed-in')
        return 'signed-in'
      }

      return 'check-email'
    },
    [],
  )

  const resendConfirmation = useCallback(async (email: string) => {
    if (supabase === null) {
      throw new Error('Подключение к Supabase не настроено.')
    }

    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: normalizeEmail(email),
      options: { emailRedirectTo: buildEmailRedirect() },
    })

    if (error) {
      logAuthError('resend', error)
      throw new Error(authErrorMessage(error, 'signup'))
    }
  }, [])

  const requestPasswordReset = useCallback(async (email: string) => {
    if (supabase === null) {
      throw new Error('Подключение к Supabase не настроено.')
    }

    const { error } = await supabase.auth.resetPasswordForEmail(
      normalizeEmail(email),
      { redirectTo: buildEmailRedirect() },
    )

    if (error) {
      logAuthError('resetPasswordForEmail', error)
      throw new Error(authErrorMessage(error, 'recovery'))
    }
  }, [])

  const updatePassword = useCallback(async (password: string) => {
    if (supabase === null) {
      throw new Error('Подключение к Supabase не настроено.')
    }

    const { error } = await supabase.auth.updateUser({ password })

    if (error) {
      logAuthError('updateUser', error)
      throw new Error(authErrorMessage(error, 'recovery'))
    }

    // Пароль сохранён: после перезагрузки шаг восстановления не нужен.
    // Состояние `recovery` оставляем включённым до экрана «Пароль обновлён».
    clearRecoveryPending()
  }, [])

  const finishRecovery = useCallback(() => {
    clearRecoveryPending()
    setRecovery(false)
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

    clearRecoveryPending()
    setRecovery(false)
    setUser(null)
    setStatus('signed-out')
  }, [])

  return {
    status,
    user,
    linkError,
    recovery,
    signIn,
    signUp,
    resendConfirmation,
    requestPasswordReset,
    updatePassword,
    finishRecovery,
    signOut,
    dismissLinkError,
  }
}
