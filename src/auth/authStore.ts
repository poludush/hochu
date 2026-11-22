/**
 * Демо-сессия: типы, ключ хранения, разбор и создание.
 *
 * ВАЖНО: это не аутентификация. Сессия — обычная запись в localStorage,
 * её можно прочитать и подделать через DevTools. Никакой защиты данных вход
 * не даёт: каталог остаётся в этом же браузере.
 */

export const SESSION_KEY = 'hochu.auth.v1'

export type MockSession = {
  version: 1
  mock: true
  email: string
  name: string
  signedInAt: string
}

export type MockAuthErrorCode = 'send-failed' | 'rate-limited' | 'google-failed'

export class MockAuthError extends Error {
  readonly code: MockAuthErrorCode
  readonly retryAfterMs: number | null

  constructor(
    code: MockAuthErrorCode,
    message: string,
    options?: { retryAfterMs?: number },
  ) {
    super(message)
    this.name = 'MockAuthError'
    this.code = code
    this.retryAfterMs = options?.retryAfterMs ?? null
  }
}

/**
 * Хранилище сессии. Намеренно минимальное: чтение, запись, удаление.
 * Переносить сюда каталог нельзя — желания живут в отдельном ключе.
 */
export interface AuthStore {
  read(): MockSession | null
  save(session: MockSession): void
  clear(): void
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function createSession(email: string, name: string): MockSession {
  return {
    version: 1,
    mock: true,
    email,
    name,
    signedInAt: new Date().toISOString(),
  }
}

export function parseStoredSession(raw: string | null): MockSession | null {
  if (raw === null) {
    return null
  }

  let data: unknown

  try {
    data = JSON.parse(raw)
  } catch {
    return null
  }

  if (!isRecord(data) || data.version !== 1 || data.mock !== true) {
    return null
  }

  if (typeof data.email !== 'string' || !data.email.includes('@')) {
    return null
  }

  if (typeof data.name !== 'string' || data.name.trim().length === 0) {
    return null
  }

  if (typeof data.signedInAt !== 'string') {
    return null
  }

  return {
    version: 1,
    mock: true,
    email: data.email,
    name: data.name,
    signedInAt: data.signedInAt,
  }
}

export function openStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}
