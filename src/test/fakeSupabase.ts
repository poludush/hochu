import { vi } from "vitest"
import type { SupabaseClient } from "@supabase/supabase-js"

export type FakeError = {
  message: string
  status?: number
  code?: string
}

export type FakeResponse = {
  data?: unknown
  error?: FakeError | null
}

type FakeQuery = {
  select: ReturnType<typeof vi.fn>
  insert: ReturnType<typeof vi.fn>
  update: ReturnType<typeof vi.fn>
  delete: ReturnType<typeof vi.fn>
  eq: ReturnType<typeof vi.fn>
  order: ReturnType<typeof vi.fn>
  upsert: ReturnType<typeof vi.fn>
  maybeSingle: ReturnType<typeof vi.fn>
  single: ReturnType<typeof vi.fn>
}

/**
 * Минимальный цепочечный двойник Supabase-клиента.
 *
 * Возвращает один и тот же ответ на любой терминальный вызов. Этого хватает,
 * чтобы проверить аргументы запросов и маппинг ответа без сети.
 */
export function createFakeSupabase(response: FakeResponse = {}) {
  const result = {
    data: response.data ?? null,
    error: response.error ?? null,
  }

  const query = {} as FakeQuery
  const chain = () => query

  query.select = vi.fn(chain)
  query.insert = vi.fn(chain)
  query.update = vi.fn(chain)
  query.delete = vi.fn(chain)
  query.eq = vi.fn(chain)
  query.order = vi.fn(() => Promise.resolve(result))
  query.upsert = vi.fn(() => Promise.resolve(result))
  query.maybeSingle = vi.fn(() => Promise.resolve(result))
  query.single = vi.fn(() => Promise.resolve(result))

  const from = vi.fn(() => query)
  const updateUser = vi.fn(() => Promise.resolve(result))
  const client = {
    from,
    auth: { updateUser },
  } as unknown as SupabaseClient

  return { client, from, query, updateUser, result }
}
