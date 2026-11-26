import type { AuthError } from '@supabase/supabase-js'

type ErrorLike = Pick<AuthError, 'message' | 'status' | 'code'> | Error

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
export function authErrorMessage(error: ErrorLike): string {
  const { message, status, code } = fieldsOf(error)
  const lower = message.toLowerCase()

  if (
    status === 429 ||
    code === 'over_request_rate_limit' ||
    code === 'over_email_send_rate_limit' ||
    lower.includes('rate limit') ||
    lower.includes('too many')
  ) {
    return 'Слишком много попыток. Подождите немного и попробуйте снова.'
  }

  if (
    lower.includes('failed to fetch') ||
    lower.includes('network') ||
    lower.includes('fetch failed') ||
    lower.includes('load failed')
  ) {
    return 'Нет связи с сервером. Проверьте подключение и попробуйте снова.'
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
    return 'Почта не подтверждена. Подтвердите её в Supabase и попробуйте снова.'
  }

  if (
    lower.includes('password') &&
    (lower.includes('at least') ||
      lower.includes('too short') ||
      lower.includes('weak'))
  ) {
    return 'Пароль должен быть не короче 6 символов.'
  }

  if (lower.includes('email address') && lower.includes('invalid')) {
    return 'Проверьте адрес: похоже, в нём опечатка'
  }

  return 'Не удалось выполнить запрос. Попробуйте снова.'
}
