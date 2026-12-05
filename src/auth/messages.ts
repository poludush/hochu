import type { AuthError } from '@supabase/supabase-js'

type ErrorLike = Pick<AuthError, 'message' | 'status' | 'code'> | Error

/** Тексты, которые нужны и в сообщениях, и в компонентах. */
export const AUTH_TEXT = {
  emailNotConfirmed:
    'Почта не подтверждена. Перейдите по ссылке из письма или запросите новое.',
  signupDisabled: 'Регистрация сейчас недоступна.',
  weakPassword:
    'Пароль слишком простой. Придумайте пароль не короче 6 символов.',
  rateLimit: 'Слишком много попыток. Подождите немного и попробуйте снова.',
  network: 'Нет связи с сервером. Проверьте подключение и попробуйте снова.',
  linkExpired:
    'Ссылка устарела или уже использована. Войдите, чтобы получить новое письмо.',
  linkFailed: 'Не удалось перейти по ссылке. Войдите и попробуйте снова.',
  recoverySessionExpired:
    'Ссылка для восстановления устарела. Запросите новую и попробуйте снова.',
  samePassword: 'Новый пароль совпадает со старым. Придумайте другой.',
} as const

/** Контекст запроса: от него зависит часть формулировок. */
export type AuthErrorContext = 'signin' | 'signup' | 'recovery'

function fieldsOf(error: ErrorLike): {
  message: string
  status?: number
  code?: string
} {
  const rich = error as Partial<Pick<AuthError, 'status' | 'code'>>

  return {
    message: error.message,
    status: error instanceof Error ? rich.status : error.status,
    code: error instanceof Error ? rich.code : error.code,
  }
}

/** Понятный русский текст вместо технического сообщения Supabase. */
export function authErrorMessage(
  error: ErrorLike,
  context: AuthErrorContext = 'signin',
): string {
  const { message, status, code } = fieldsOf(error)
  const lower = message.toLowerCase()

  if (
    status === 429 ||
    code === 'over_request_rate_limit' ||
    code === 'over_email_send_rate_limit' ||
    lower.includes('rate limit') ||
    lower.includes('too many')
  ) {
    return AUTH_TEXT.rateLimit
  }

  if (
    lower.includes('failed to fetch') ||
    lower.includes('network') ||
    lower.includes('fetch failed') ||
    lower.includes('load failed')
  ) {
    return AUTH_TEXT.network
  }

  if (
    code === 'invalid_api_key' ||
    lower.includes('invalid api key') ||
    lower.includes('no api key found')
  ) {
    return 'Ключ Supabase не подходит к проекту. Скопируйте Publishable key из Project Settings → API Keys в .env.local и перезапустите dev-сервер.'
  }

  if (
    code === 'invalid_credentials' ||
    lower.includes('invalid login credentials') ||
    lower.includes('invalid password')
  ) {
    return 'Неверная почта или пароль. Проверьте раскладку и попробуйте снова.'
  }

  if (code === 'email_not_confirmed' || lower.includes('email not confirmed')) {
    return AUTH_TEXT.emailNotConfirmed
  }

  if (
    code === 'signup_disabled' ||
    lower.includes('signups not allowed') ||
    lower.includes('signup is disabled') ||
    lower.includes('signups are disabled')
  ) {
    return AUTH_TEXT.signupDisabled
  }

  if (
    code === 'same_password' ||
    lower.includes('different from the old password') ||
    lower.includes('same password')
  ) {
    return AUTH_TEXT.samePassword
  }

  if (
    code === 'session_not_found' ||
    lower.includes('auth session missing') ||
    lower.includes('session missing')
  ) {
    return AUTH_TEXT.recoverySessionExpired
  }

  if (
    code === 'weak_password' ||
    (lower.includes('password') &&
      (lower.includes('at least') ||
        lower.includes('too short') ||
        lower.includes('weak') ||
        lower.includes('should be')))
  ) {
    return context === 'signup'
      ? AUTH_TEXT.weakPassword
      : 'Пароль должен быть не короче 6 символов.'
  }

  if (lower.includes('email address') && lower.includes('invalid')) {
    return 'Проверьте адрес: похоже, в нём опечатка'
  }

  return 'Не удалось выполнить запрос. Попробуйте снова.'
}

/** Текст для ссылки, которая вернулась с ошибкой. */
export function authLinkErrorMessage(errorCode: string | null): string {
  if (
    errorCode === 'otp_expired' ||
    errorCode === 'access_denied' ||
    errorCode === 'token_expired'
  ) {
    return AUTH_TEXT.linkExpired
  }

  return AUTH_TEXT.linkFailed
}
