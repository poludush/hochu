import { vi } from "vitest"
import type {
  AuthChangeEvent,
  Session,
  SupabaseClient,
  User,
} from "@supabase/supabase-js"

export type FakeAuthError = {
  message: string
  status?: number
  code?: string
}

export type FakeSupabaseAuthOptions = {
  session?: Session | null
  getSessionError?: FakeAuthError | null
  signInResult?: { data: { user: User | null }; error: FakeAuthError | null }
  signUpResult?: {
    data: { user: User | null; session: Session | null }
    error: FakeAuthError | null
  }
  resendError?: FakeAuthError | null
  resetPasswordError?: FakeAuthError | null
  updateUserError?: FakeAuthError | null
  signOutError?: FakeAuthError | null
}

/**
 * Двойник `supabase.auth` для тестов `useAuth`.
 *
 * Повторяет ровно тот контракт, который использует приложение:
 * `getSession`, `onAuthStateChange`, `signInWithPassword`, `signUp`,
 * `resend`, `signOut`.
 * Событие входа/выхода можно «прислать» вручную через `emit`.
 */
export function createFakeSupabaseAuth(options: FakeSupabaseAuthOptions = {}) {
  const listeners: Array<
    (event: AuthChangeEvent, session: Session | null) => void
  > = []

  const getSession = vi.fn(async () => ({
    data: { session: options.session ?? null },
    error: options.getSessionError ?? null,
  }))

  const unsubscribe = vi.fn()

  const onAuthStateChange = vi.fn(
    (callback: (event: AuthChangeEvent, session: Session | null) => void) => {
      listeners.push(callback)
      return { data: { subscription: { unsubscribe } } }
    },
  )

  const signInWithPassword = vi.fn(
    async (_credentials: { email: string; password: string }) =>
      options.signInResult ?? { data: { user: null }, error: null },
  )

  const signUp = vi.fn(
    async (_credentials: {
      email: string
      password: string
      options?: {
        emailRedirectTo?: string
        data?: Record<string, unknown>
      }
    }) =>
      options.signUpResult ?? {
        data: { user: null, session: null },
        error: null,
      },
  )

  const resend = vi.fn(
    async (_payload: {
      type: "signup" | "email_change"
      email: string
      options?: {
        emailRedirectTo?: string
        data?: Record<string, unknown>
      }
    }) => ({ data: {}, error: options.resendError ?? null }),
  )

  const resetPasswordForEmail = vi.fn(
    async (_email: string, _options?: { redirectTo?: string }) => ({
      data: {},
      error: options.resetPasswordError ?? null,
    }),
  )

  const updateUser = vi.fn(
    async (_attributes: {
      password?: string
      data?: Record<string, unknown>
    }) => ({
      data: { user: options.session?.user ?? null },
      error: options.updateUserError ?? null,
    }),
  )

  const signOut = vi.fn(async () => ({ error: options.signOutError ?? null }))

  const client = {
    auth: {
      getSession,
      onAuthStateChange,
      signInWithPassword,
      signUp,
      resend,
      resetPasswordForEmail,
      updateUser,
      signOut,
    },
  } as unknown as SupabaseClient

  return {
    client,
    getSession,
    onAuthStateChange,
    signInWithPassword,
    signUp,
    resend,
    resetPasswordForEmail,
    updateUser,
    signOut,
    unsubscribe,
    emit(event: AuthChangeEvent, session: Session | null) {
      for (const listener of listeners) {
        listener(event, session)
      }
    },
  }
}
