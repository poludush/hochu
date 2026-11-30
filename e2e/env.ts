import { existsSync, readFileSync } from "node:fs"
import path from "node:path"

let isLoaded = false

function unquote(value: string): string {
  const trimmed = value.trim()

  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1)
  }

  return trimmed
}

/**
 * Читает простой `.env.local` для локального запуска smoke-тестов.
 * Playwright, в отличие от Vite, не делает этого сам.
 *
 * Значения только попадают в process.env и никогда не печатаются.
 */
export function loadLocalEnv(): void {
  if (isLoaded) {
    return
  }

  isLoaded = true

  const file = path.resolve(process.cwd(), ".env.local")

  if (!existsSync(file)) {
    return
  }

  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line)

    if (match === null) {
      continue
    }

    const [, key, rawValue] = match

    if (key === undefined || rawValue === undefined) {
      continue
    }

    if (process.env[key] !== undefined) {
      continue
    }

    process.env[key] = unquote(rawValue)
  }
}

export type SmokeCredentials = {
  email: string
  password: string
}

/**
 * Возвращает данные тестового аккаунта или null, если они не заданы.
 * Сами значения наружу не логируются.
 */
export function getSmokeCredentials(): SmokeCredentials | null {
  loadLocalEnv()

  const email = process.env.SMOKE_TEST_EMAIL?.trim()
  const password = process.env.SMOKE_TEST_PASSWORD

  if (email === undefined || email.length === 0 || password === undefined || password.length === 0) {
    return null
  }

  return { email, password }
}
