import type { SupabaseClient } from '@supabase/supabase-js'
import type { CategoryId, Status, Wish } from '../types'
import {
  makeWishId,
  type CatalogLoad,
  type ReadErrorReason,
  type WishRepository,
} from './wishRepository'

const COLUMNS = 'id,title,category,status,created_at,url'

type WishRow = {
  id: string
  title: string
  category: CategoryId
  status: Status
  created_at: string
  url: string | null
}

export class CloudWriteError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CloudWriteError'
  }
}

function isNetworkError(error: { message?: string }): boolean {
  const message = error.message?.toLowerCase() ?? ''
  return (
    message.includes('failed to fetch') ||
    message.includes('fetch failed') ||
    message.includes('network') ||
    message.includes('load failed')
  )
}

function readErrorReason(error: {
  message?: string
  status?: number
  code?: string
}): ReadErrorReason {
  if (
    error.status === 401 ||
    error.status === 403 ||
    error.code === 'PGRST301' ||
    error.code === '42501'
  ) {
    return 'session'
  }

  if (isNetworkError(error)) {
    return 'network'
  }

  return 'server'
}

function writeErrorMessage(error: {
  message?: string
  status?: number
  code?: string
}): string {
  if (readErrorReason(error) === 'session') {
    return 'Сессия истекла. Войдите снова, введённые данные сохранены.'
  }

  if (isNetworkError(error)) {
    return 'Нет связи с сервером. Проверьте подключение и попробуйте снова.'
  }

  return 'Сервер не сохранил изменения. Попробуйте ещё раз.'
}

function mapRow(row: WishRow): Wish {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    status: row.status,
    createdAt: new Date(row.created_at).toISOString(),
    ...(row.url === null ? {} : { url: row.url }),
  }
}

function normalizeInput(input: {
  title?: string
  category?: CategoryId
  url?: string | null
}): { title?: string; category?: CategoryId; url?: string | null } {
  const result: { title?: string; category?: CategoryId; url?: string | null } =
    {}

  if (input.title !== undefined) {
    const title = input.title.trim().slice(0, 120)

    if (title.length === 0) {
      throw new CloudWriteError('Название не может быть пустым.')
    }

    result.title = title
  }

  if (input.category !== undefined) {
    result.category = input.category
  }

  if (input.url !== undefined) {
    const url = input.url === null ? '' : input.url.trim()

    if (url !== '' && !/^https?:\/\//i.test(url)) {
      throw new CloudWriteError('Ссылка должна начинаться с http:// или https://')
    }

    if (url.length > 2048) {
      throw new CloudWriteError('Ссылка слишком длинная.')
    }

    result.url = url === '' ? null : url
  }

  return result
}

/**
 * Облачный каталог в `public.wishes`.
 *
 * `user_id` всегда берётся из активной сессии. RLS на сервере дополнительно
 * проверяет, что пользователь читает и меняет только свои строки.
 */
export function createSupabaseWishRepository(
  client: SupabaseClient,
  userId: string,
): WishRepository {
  let items: Wish[] = []

  async function selectAll(): Promise<CatalogLoad> {
    const { data, error } = await client
      .from('wishes')
      .select(COLUMNS)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('[hochu] Не удалось загрузить желания.', error)
      return {
        status: 'read-error',
        reason: readErrorReason(error),
        raw: null,
        message:
          readErrorReason(error) === 'session'
            ? 'Сессия истекла. Войдите снова.'
            : readErrorReason(error) === 'network'
              ? 'Нет связи с сервером. Проверьте подключение и попробуйте снова.'
              : 'Сервер временно недоступен. Попробуйте ещё раз.',
      }
    }

    items = ((data ?? []) as WishRow[]).map(mapRow)
    return { status: 'ready', items: [...items], storage: 'cloud' }
  }

  function rowFor(wish: Wish) {
    return {
      id: wish.id,
      user_id: userId,
      title: wish.title,
      category: wish.category,
      status: wish.status,
      url: wish.url ?? null,
      created_at: wish.createdAt,
    }
  }

  return {
    load: selectAll,
    retry: selectAll,

    async add(input) {
      const normalized = normalizeInput({
        title: input.title,
        category: input.category,
        url: input.url ?? null,
      })

      const wish: Wish = {
        id: makeWishId(),
        title: normalized.title ?? '',
        category: input.category,
        status: 'want',
        createdAt: new Date().toISOString(),
        ...(normalized.url === null || normalized.url === undefined
          ? {}
          : { url: normalized.url }),
      }

      const { data, error } = await client
        .from('wishes')
        .insert(rowFor(wish))
        .select(COLUMNS)
        .single()

      if (error) {
        console.error('[hochu] Не удалось добавить желание.', error)
        throw new CloudWriteError(writeErrorMessage(error))
      }

      const created = mapRow(data as WishRow)
      items = [created, ...items]
      return created
    },

    async update(id, patch) {
      const normalized = normalizeInput(patch)

      const { data, error } = await client
        .from('wishes')
        .update(normalized)
        .eq('id', id)
        .select(COLUMNS)
        .maybeSingle()

      if (error) {
        console.error('[hochu] Не удалось обновить желание.', error)
        throw new CloudWriteError(writeErrorMessage(error))
      }

      if (data === null) {
        throw new CloudWriteError(
          'Желание не найдено. Возможно, оно уже удалено.',
        )
      }

      const updated = mapRow(data as WishRow)
      items = items.map((item) => (item.id === id ? updated : item))
    },

    async remove(id) {
      const { data, error } = await client
        .from('wishes')
        .delete()
        .eq('id', id)
        .select('id')
        .maybeSingle()

      if (error) {
        console.error('[hochu] Не удалось удалить желание.', error)
        throw new CloudWriteError(writeErrorMessage(error))
      }

      if (data === null) {
        throw new CloudWriteError(
          'Желание не найдено. Возможно, оно уже удалено.',
        )
      }

      items = items.filter((item) => item.id !== id)
    },

    async restore(wish) {
      const { data, error } = await client
        .from('wishes')
        .upsert(rowFor(wish), { onConflict: 'id' })
        .select(COLUMNS)
        .single()

      if (error) {
        console.error('[hochu] Не удалось восстановить желание.', error)
        throw new CloudWriteError(writeErrorMessage(error))
      }

      const restored = mapRow(data as WishRow)
      items = [restored, ...items.filter((item) => item.id !== wish.id)]
    },

    async setStatus(id, status) {
      const { data, error } = await client
        .from('wishes')
        .update({ status })
        .eq('id', id)
        .select(COLUMNS)
        .maybeSingle()

      if (error) {
        console.error('[hochu] Не удалось изменить статус.', error)
        throw new CloudWriteError(writeErrorMessage(error))
      }

      if (data === null) {
        throw new CloudWriteError(
          'Желание не найдено. Возможно, оно уже удалено.',
        )
      }

      const updated = mapRow(data as WishRow)
      items = items.map((item) => (item.id === id ? updated : item))
    },

    getRawData() {
      return JSON.stringify({ version: 1, items })
    },

    hasBackup() {
      return false
    },

    async resetToEmpty() {
      throw new CloudWriteError(
        'Сброс каталога в облачном режиме не поддерживается.',
      )
    },
  }
}
