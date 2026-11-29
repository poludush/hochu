import type { User } from "@supabase/supabase-js"
import type { Wish } from "../types"

export function makeWish(overrides: Partial<Wish> = {}): Wish {
  return {
    id: "wish-1",
    title: "Пад тай",
    category: "food",
    status: "want",
    createdAt: "2026-11-29T10:00:00.000Z",
    ...overrides,
  }
}

export function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: "user-1",
    app_metadata: {},
    user_metadata: {},
    aud: "authenticated",
    created_at: "2026-11-29T10:00:00.000Z",
    email: "anna@example.com",
    ...overrides,
  } as User
}
