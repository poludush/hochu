export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

/** Минимальная длина пароля, которую принимает Supabase по умолчанию. */
export const MIN_PASSWORD_LENGTH = 6

/** Максимальная длина отображаемого имени. */
export const MAX_NAME_LENGTH = 40

export function isValidPassword(value: string): boolean {
  return value.length >= MIN_PASSWORD_LENGTH
}

/** Обрезает пробелы и ограничивает длину имени. Пустое имя — это `''`. */
export function normalizeName(value: string): string {
  return value.trim().slice(0, MAX_NAME_LENGTH)
}

export function displayNameFromEmail(email: string): string {
  const localPart = normalizeEmail(email).split('@')[0] ?? ''
  return localPart.length > 0 ? localPart : 'Пользователь'
}

/**
 * Имя из профиля Supabase; если его нет — локальная часть почты.
 * Старые аккаунты без имени продолжают работать.
 */
export function displayNameFromUser(user: {
  email?: string | null
  user_metadata?: Record<string, unknown> | null
}): string {
  const raw = user.user_metadata?.name
  const name = typeof raw === 'string' ? raw.trim() : ''

  return name.length > 0
    ? name.slice(0, MAX_NAME_LENGTH)
    : displayNameFromEmail(user.email ?? '')
}

export function initialOf(name: string): string {
  const first = Array.from(name.trim())[0]
  return first !== undefined ? first.toLocaleUpperCase('ru-RU') : '?'
}
