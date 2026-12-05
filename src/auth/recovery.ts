/**
 * Флаг незавершённого восстановления пароля.
 *
 * Supabase кладёт токены восстановления в hash и сразу создаёт сессию.
 * Если пользователь обновит страницу на шаге «Новый пароль», hash уже
 * очищен, поэтому флаг храним в `sessionStorage` до сохранения пароля.
 *
 * Ключ живёт только в текущей вкладке и сбрасывается при выходе.
 */
const RECOVERY_KEY = 'hochu.password-recovery.v1'

export function isRecoveryPending(): boolean {
  if (typeof window === 'undefined') {
    return false
  }

  try {
    return window.sessionStorage.getItem(RECOVERY_KEY) === '1'
  } catch {
    return false
  }
}

export function markRecoveryPending(): void {
  if (typeof window === 'undefined') {
    return
  }

  try {
    window.sessionStorage.setItem(RECOVERY_KEY, '1')
  } catch {
    // Хранилище может быть недоступно: тогда шаг не переживёт refresh.
  }
}

export function clearRecoveryPending(): void {
  if (typeof window === 'undefined') {
    return
  }

  try {
    window.sessionStorage.removeItem(RECOVERY_KEY)
  } catch {
    // Ничего не делаем: при следующем восстановлении флаг перезапишется.
  }
}
