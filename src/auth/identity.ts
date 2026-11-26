export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

/** Минимальная длина пароля, которую принимает Supabase по умолчанию. */
export const MIN_PASSWORD_LENGTH = 6

export function isValidPassword(value: string): boolean {
  return value.length >= MIN_PASSWORD_LENGTH
}

export function displayNameFromEmail(email: string): string {
  const localPart = normalizeEmail(email).split('@')[0] ?? ''
  return localPart.length > 0 ? localPart : 'Пользователь'
}

export function initialOf(name: string): string {
  const first = name.trim().charAt(0)
  return first.length > 0 ? first.toLocaleUpperCase('ru-RU') : '?'
}
