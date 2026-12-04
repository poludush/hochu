import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { readAuthLink, type AuthLink } from '../auth/links'

const url = import.meta.env.VITE_SUPABASE_URL?.trim() ?? ''
const publishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? ''

/**
 * Публичная конфигурация Supabase.
 *
 * `publishable`/`anon` key публичен по дизайну: доступ к данным ограничивает
 * только RLS. `service_role` key здесь не используется никогда.
 */
export const isSupabaseConfigured = url.length > 0 && publishableKey.length > 0

/**
 * Снимок ссылки из письма, сделанный **до** `createClient`.
 *
 * supabase-js с `detectSessionInUrl` разбирает hash и затирает его, поэтому
 * ошибку (`error_code`) нужно прочитать заранее.
 */
export const initialAuthLink: AuthLink | null =
  typeof window === 'undefined' ? null : readAuthLink(window.location.hash)

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url, publishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null
