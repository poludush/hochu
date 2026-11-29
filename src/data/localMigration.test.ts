import { describe, expect, it } from "vitest"
import {
  hasLocalMigrationFlag,
  markLocalMigrated,
  migrateLocalWishes,
} from "./localMigration"
import { createFakeSupabase } from "../test/fakeSupabase"
import { makeUser, makeWish } from "../test/factories"

describe("localMigration", () => {
  it("пустой список не вызывает upsert", async () => {
    const fake = createFakeSupabase()

    await migrateLocalWishes(fake.client, "user-1", [])

    expect(fake.query.upsert).not.toHaveBeenCalled()
  })

  it("переносит поля и user_id одним upsert с ignoreDuplicates", async () => {
    const fake = createFakeSupabase()
    const wish = makeWish({ url: "https://example.com" })

    await migrateLocalWishes(fake.client, "user-1", [wish])

    const [rows, options] = fake.query.upsert.mock.calls[0] ?? []

    expect(rows).toEqual([
      {
        id: wish.id,
        user_id: "user-1",
        title: wish.title,
        category: wish.category,
        status: wish.status,
        url: wish.url,
        created_at: wish.createdAt,
      },
    ])
    expect(options).toEqual({ onConflict: "id", ignoreDuplicates: true })
  })

  it("сетевая ошибка даёт понятный текст и не трогает локальную копию", async () => {
    const fake = createFakeSupabase({
      error: { message: "Failed to fetch" },
    })

    await expect(
      migrateLocalWishes(fake.client, "user-1", [makeWish()]),
    ).rejects.toThrow(
      "Нет связи с сервером. Локальные желания не изменены, попробуйте снова.",
    )
  })

  it("markLocalMigrated сохраняет прежние metadata", async () => {
    const fake = createFakeSupabase({ data: null })
    const user = makeUser({ user_metadata: { theme: "dark" } })

    await markLocalMigrated(fake.client, user)

    expect(fake.updateUser).toHaveBeenCalledWith({
      data: { theme: "dark", local_migrated: true },
    })
  })

  it("hasLocalMigrationFlag читает только true", () => {
    expect(
      hasLocalMigrationFlag(makeUser({ user_metadata: { local_migrated: true } })),
    ).toBe(true)
    expect(hasLocalMigrationFlag(makeUser())).toBe(false)
    expect(
      hasLocalMigrationFlag(
        makeUser({ user_metadata: { local_migrated: "true" } }),
      ),
    ).toBe(false)
  })
})
