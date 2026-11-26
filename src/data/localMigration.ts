import type { SupabaseClient, User } from '@supabase/supabase-js'
import type { Wish } from '../types'

export function hasLocalMigrationFlag(user: User): boolean {
  return user.user_metadata?.local_migrated === true
}

function migrationErrorMessage(error: { message?: string }): string {
  const lower = error.message?.toLowerCase() ?? ''

  if (
    lower.includes('failed to fetch') ||
    lower.includes('network') ||
    lower.includes('load failed')
  ) {
    return 'Нет связи с сервером. Локальные желания не изменены, попробуйте снова.'
  }

  return 'Не удалось перенести желания. Локальная копия не изменена, попробуйте снова.'
}

/**
 * Один bulk-upsert по `id` с игнорированием уже существующих строк.
 *
 * Повторный запуск безопасен: дублей не будет, чужие `id` не перезапишутся
 * (RLS не разрешит вставку с чужим `user_id`).
 */
export async function migrateLocalWishes(
  client: SupabaseClient,
  userId: string,
  items: Wish[],
): Promise<void> {
  if (items.length === 0) {
    return
  }

  const rows = items.map((wish) => ({
    id: wish.id,
    user_id: userId,
    title: wish.title,
    category: wish.category,
    status: wish.status,
    url: wish.url ?? null,
    created_at: wish.createdAt,
  }))

  const { error } = await client.from('wishes').upsert(rows, {
    onConflict: 'id',
    ignoreDuplicates: true,
  })

  if (error) {
    console.error('[hochu] Не удалось перенести локальные желания.', error)
    throw new Error(migrationErrorMessage(error))
  }
}

/**
 * Флаг хранится в `user_metadata`, а не в новом ключе localStorage.
 * Существующие метаданные сохраняются.
 */
export async function markLocalMigrated(
  client: SupabaseClient,
  user: User,
): Promise<void> {
  const { error } = await client.auth.updateUser({
    data: { ...user.user_metadata, local_migrated: true },
  })

  if (error) {
    console.error('[hochu] Не удалось сохранить флаг миграции.', error)
    throw new Error(
      'Желания перенесены, но не удалось сохранить отметку о переносе. При следующем входе перенос предложится снова — дублей не будет.',
    )
  }
}
