import { createClient, type SupabaseClient } from '@supabase/supabase-js'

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

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url, publishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null
