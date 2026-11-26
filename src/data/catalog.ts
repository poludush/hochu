import type { SupabaseClient } from '@supabase/supabase-js'
import { createSupabaseWishRepository } from './supabaseWishRepository'
import type { CatalogLoad, WishRepository } from './wishRepository'

export type OpenedCatalog = {
  repository: WishRepository
  load: CatalogLoad
}

/**
 * Открывает облачный каталог после входа.
 *
 * Локального резервного режима здесь нет: если сервер недоступен, показываем
 * экран сетевой ошибки, а не начинаем молча писать в localStorage.
 */
export async function openCloudCatalog(
  client: SupabaseClient,
  userId: string,
): Promise<OpenedCatalog> {
  const repository = createSupabaseWishRepository(client, userId)

  try {
    return { repository, load: await repository.load() }
  } catch (error) {
    console.error('[hochu] Не удалось открыть облачный каталог.', error)

    return {
      repository,
      load: {
        status: 'read-error',
        reason: 'server',
        raw: null,
        message: 'Сервер временно недоступен. Попробуйте ещё раз.',
      },
    }
  }
}
