/**
 * Ссылки из писем Supabase.
 *
 * Поток — implicit: Supabase возвращает пользователя на адрес приложения
 * с токенами или ошибкой в hash. `readAuthLink` читает hash синхронно, пока
 * supabase-js его не обработал и не затёр.
 */

/** Тип ссылки, которую вернул Supabase. */
export type AuthLinkType = 'signup' | 'recovery' | 'error'

export type AuthLink = {
  type: AuthLinkType
  errorCode: string | null
  errorDescription: string | null
}

/**
 * Куда Supabase вернёт пользователя после письма.
 *
 * Учитывает `BASE_URL`: на GitHub Pages приложение живёт в `/hochu/`,
 * локально — в корне.
 */
export function buildEmailRedirect(): string {
  if (typeof window === 'undefined') {
    return ''
  }

  const base = import.meta.env.BASE_URL || '/'
  const path = base.endsWith('/') ? base : `${base}/`

  return `${window.location.origin}${path}`
}

function hashParams(hash: string): URLSearchParams {
  return new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash)
}

/** Разбирает hash после перехода по ссылке. */
export function readAuthLink(hash: string): AuthLink | null {
  if (hash.length === 0) {
    return null
  }

  const params = hashParams(hash)
  const errorCode = params.get('error_code') ?? params.get('error')

  if (errorCode !== null) {
    return {
      type: 'error',
      errorCode,
      errorDescription: params.get('error_description'),
    }
  }

  const type = params.get('type')

  if (type === 'signup' || type === 'recovery') {
    return { type, errorCode: null, errorDescription: null }
  }

  return null
}

/**
 * Убирает hash из адресной строки, чтобы токены не оставались в истории.
 * Вызывать после того, как supabase-js прочитал сессию.
 */
export function clearAuthLink(): void {
  if (typeof window === 'undefined' || window.location.hash.length === 0) {
    return
  }

  window.history.replaceState(
    null,
    '',
    `${window.location.pathname}${window.location.search}`,
  )
}
