import { describe, expect, it } from "vitest"
import { createSupabaseWishRepository } from "./supabaseWishRepository"
import { createFakeSupabase } from "../test/fakeSupabase"

const userId = "user-1"

const row = {
  id: "wish-1",
  title: "Пад тай",
  category: "food",
  status: "want",
  created_at: "2026-11-29T10:00:00+03:00",
  url: null,
}

describe("createSupabaseWishRepository", () => {
  it("add нормализует название и отправляет строку с user_id", async () => {
    const fake = createFakeSupabase({ data: row })
    const repository = createSupabaseWishRepository(fake.client, userId)

    const wish = await repository.add({
      title: "  Пад тай  ",
      category: "food",
      url: " https://example.com ",
    })

    const inserted = fake.query.insert.mock.calls[0]?.[0] as Record<
      string,
      unknown
    >

    expect(inserted).toMatchObject({
      user_id: userId,
      title: "Пад тай",
      category: "food",
      status: "want",
      url: "https://example.com",
    })
    expect(inserted.id).toEqual(expect.any(String))
    expect(inserted.created_at).toEqual(expect.any(String))
    expect(wish).toMatchObject({
      id: "wish-1",
      title: "Пад тай",
      category: "food",
      status: "want",
      createdAt: "2026-11-29T07:00:00.000Z",
    })
    expect(wish.url).toBeUndefined()
  })

  it("add отклоняет пустое название до запроса", async () => {
    const fake = createFakeSupabase({ data: row })
    const repository = createSupabaseWishRepository(fake.client, userId)

    await expect(
      repository.add({ title: "   ", category: "food" }),
    ).rejects.toThrow("Название не может быть пустым.")
    expect(fake.query.insert).not.toHaveBeenCalled()
  })

  it("add отклоняет не-http ссылку и слишком длинную ссылку", async () => {
    const fake = createFakeSupabase({ data: row })
    const repository = createSupabaseWishRepository(fake.client, userId)

    await expect(
      repository.add({
        title: "Пад тай",
        category: "food",
        url: "ftp://example.com",
      }),
    ).rejects.toThrow("Ссылка должна начинаться с http:// или https://")

    await expect(
      repository.add({
        title: "Пад тай",
        category: "food",
        url: `https://example.com/${"a".repeat(2048)}`,
      }),
    ).rejects.toThrow("Ссылка слишком длинная.")
    expect(fake.query.insert).not.toHaveBeenCalled()
  })

  it("update с url: null очищает ссылку", async () => {
    const fake = createFakeSupabase({ data: row })
    const repository = createSupabaseWishRepository(fake.client, userId)

    await repository.update("wish-1", { url: null })

    expect(fake.query.update).toHaveBeenCalledWith({ url: null })
    expect(fake.query.eq).toHaveBeenCalledWith("id", "wish-1")
  })

  it("update сообщает, если запись уже удалена", async () => {
    const fake = createFakeSupabase({ data: null })
    const repository = createSupabaseWishRepository(fake.client, userId)

    await expect(
      repository.update("wish-1", { title: "Новое" }),
    ).rejects.toThrow("Желание не найдено. Возможно, оно уже удалено.")
  })

  it("load возвращает ready, сортирует по created_at desc и маппит строки", async () => {
    const fake = createFakeSupabase({ data: [row] })
    const repository = createSupabaseWishRepository(fake.client, userId)

    const load = await repository.load()

    expect(fake.query.order).toHaveBeenCalledWith("created_at", {
      ascending: false,
    })
    expect(load).toEqual({
      status: "ready",
      storage: "cloud",
      items: [
        {
          id: "wish-1",
          title: "Пад тай",
          category: "food",
          status: "want",
          createdAt: "2026-11-29T07:00:00.000Z",
        },
      ],
    })
  })

  it("load при 401 даёт ошибку сессии", async () => {
    const fake = createFakeSupabase({
      error: { message: "JWT expired", status: 401 },
    })
    const repository = createSupabaseWishRepository(fake.client, userId)

    await expect(repository.load()).resolves.toEqual({
      status: "read-error",
      reason: "session",
      raw: null,
      message: "Сессия истекла. Войдите снова.",
    })
  })

  it("load при сетевой ошибке даёт ошибку сети", async () => {
    const fake = createFakeSupabase({
      error: { message: "Failed to fetch" },
    })
    const repository = createSupabaseWishRepository(fake.client, userId)

    await expect(repository.load()).resolves.toMatchObject({
      status: "read-error",
      reason: "network",
      message: "Нет связи с сервером. Проверьте подключение и попробуйте снова.",
    })
  })

  it("load при ошибке сервера даёт общий текст", async () => {
    const fake = createFakeSupabase({
      error: { message: "Internal error", status: 500 },
    })
    const repository = createSupabaseWishRepository(fake.client, userId)

    await expect(repository.load()).resolves.toMatchObject({
      status: "read-error",
      reason: "server",
      message: "Сервер временно недоступен. Попробуйте ещё раз.",
    })
  })

  it("add при ошибке записи бросает понятный текст", async () => {
    const fake = createFakeSupabase({
      error: { message: "new row violates row-level security policy", status: 403 },
    })
    const repository = createSupabaseWishRepository(fake.client, userId)

    await expect(
      repository.add({ title: "Пад тай", category: "food" }),
    ).rejects.toThrow("Сессия истекла. Войдите снова, введённые данные сохранены.")
  })
})
