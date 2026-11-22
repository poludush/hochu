/**
 * Вымышленные данные демо-входа.
 *
 * Ничего не отправляется и не проверяется: код фиксированный, аккаунты
 * нарисованы в коде, Google не вызывается. Почта определяет сценарий,
 * чтобы ошибки можно было проверять руками.
 */

import { MockAuthError, createSession, type MockSession } from './authStore'

export const DEMO_CODE = '123456'
export const EXPIRED_CODE = '000000'

export const MAX_ATTEMPTS = 3
export const RESEND_SECONDS = 60
export const CODE_TTL_MS = 5 * 60 * 1000

const SEND_MS = 800
const VERIFY_MS = 1200
const GOOGLE_MS = 1500
const SLOW_SEND_MS = 3000
const RATE_LIMIT_MS = 10_000

export type EmailScenario = 'ok' | 'fail' | 'limit' | 'slow'

const SCENARIOS: Record<string, EmailScenario> = {
  'fail@example.com': 'fail',
  'limit@example.com': 'limit',
  'slow@example.com': 'slow',
}

const NAMES: Record<string, string> = {
  'anna@example.com': 'Анна',
  'ivan@example.com': 'Иван',
}

export type MockGoogleAccount = {
  email: string
  name: string
}

export const GOOGLE_ACCOUNTS: readonly MockGoogleAccount[] = [
  { email: 'anna@example.com', name: 'Анна' },
  { email: 'ivan@example.com', name: 'Иван' },
]

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

export function emailScenario(email: string): EmailScenario {
  return SCENARIOS[normalizeEmail(email)] ?? 'ok'
}

export function nameForEmail(email: string): string {
  const normalized = normalizeEmail(email)
  return NAMES[normalized] ?? (normalized.split('@')[0] || normalized)
}

export function initialOf(name: string): string {
  const first = name.trim().charAt(0)
  return first.length > 0 ? first.toLocaleUpperCase('ru-RU') : '?'
}

export function attemptsWord(count: number): string {
  const mod100 = count % 100
  const mod10 = count % 10

  if (mod100 >= 11 && mod100 <= 14) {
    return 'попыток'
  }
  if (mod10 === 1) {
    return 'попытка'
  }
  if (mod10 >= 2 && mod10 <= 4) {
    return 'попытки'
  }
  return 'попыток'
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}

/** Имитация отправки письма: задержка и два сценария ошибки. */
export async function simulateSendCode(email: string): Promise<void> {
  const scenario = emailScenario(email)

  await wait(scenario === 'slow' ? SLOW_SEND_MS : SEND_MS)

  if (scenario === 'fail') {
    throw new MockAuthError(
      'send-failed',
      'Не удалось отправить код. Попробуйте снова.',
    )
  }

  if (scenario === 'limit') {
    throw new MockAuthError(
      'rate-limited',
      'Слишком много попыток. Попробуйте позже.',
      { retryAfterMs: RATE_LIMIT_MS },
    )
  }
}

export type VerifyResult =
  | { status: 'ok' }
  | { status: 'wrong'; attemptsLeft: number }
  | { status: 'blocked' }
  | { status: 'expired' }

/** Имитация проверки кода. Сеть не используется. */
export async function simulateVerifyCode(input: {
  code: string
  sentAt: number
  attemptsLeft: number
}): Promise<VerifyResult> {
  await wait(VERIFY_MS)

  if (input.attemptsLeft <= 0) {
    return { status: 'blocked' }
  }

  const isExpired =
    input.code === EXPIRED_CODE ||
    Date.now() - input.sentAt > CODE_TTL_MS

  if (isExpired) {
    return { status: 'expired' }
  }

  if (input.code === DEMO_CODE) {
    return { status: 'ok' }
  }

  const attemptsLeft = input.attemptsLeft - 1

  if (attemptsLeft <= 0) {
    return { status: 'blocked' }
  }

  return { status: 'wrong', attemptsLeft }
}

/** Имитация окна Google: только задержка, аккаунт уже выбран в нашем UI. */
export async function simulateGoogleConnect(): Promise<void> {
  await wait(GOOGLE_MS)
}

export function createSessionFor(email: string): MockSession {
  return createSession(email, nameForEmail(email))
}
