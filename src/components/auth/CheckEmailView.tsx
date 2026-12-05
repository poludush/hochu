import { useEffect, useState } from 'react'

const COOLDOWN_SECONDS = 60
const COOLDOWN_MS = COOLDOWN_SECONDS * 1000

type CheckEmailViewProps = {
  email: string
  /** Подтверждение регистрации или восстановление пароля. */
  kind?: 'signup' | 'recovery'
  onResend: (email: string) => Promise<void>
  onChangeEmail: () => void
  onSignIn: () => void
  /** Письмо только что отправлено — сразу включаем кулдаун. */
  initialCooldown?: boolean
}

export function CheckEmailView({
  email,
  kind = 'signup',
  onResend,
  onChangeEmail,
  onSignIn,
  initialCooldown = true,
}: CheckEmailViewProps) {
  const [deadline, setDeadline] = useState(() =>
    initialCooldown ? Date.now() + COOLDOWN_MS : Date.now(),
  )
  const [now, setNow] = useState(() => Date.now())
  const [isResending, setIsResending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sentAgain, setSentAgain] = useState(false)

  const remaining = Math.max(0, Math.ceil((deadline - now) / 1000))
  const isCoolingDown = remaining > 0

  useEffect(() => {
    if (!isCoolingDown) {
      return
    }

    const timer = window.setInterval(() => {
      setNow(Date.now())
    }, 1000)

    return () => {
      window.clearInterval(timer)
    }
  }, [isCoolingDown, deadline])

  async function handleResend() {
    if (isResending || isCoolingDown) {
      return
    }

    setIsResending(true)
    setError(null)
    setSentAgain(false)

    try {
      await onResend(email)
      setSentAgain(true)
      setDeadline(Date.now() + COOLDOWN_MS)
      setNow(Date.now())
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Не удалось отправить письмо. Попробуйте снова.',
      )
    } finally {
      setIsResending(false)
    }
  }

  return (
    <div className="auth-form">
      <p className="auth-subtitle">
        {kind === 'recovery' ? (
          <>
            Мы отправили ссылку для восстановления пароля на{' '}
            <strong>{email}</strong>. Перейдите по ней, чтобы задать новый
            пароль.
          </>
        ) : (
          <>
            Мы отправили ссылку на <strong>{email}</strong>. Перейдите по ней,
            чтобы подтвердить почту и войти.
          </>
        )}
      </p>

      <p className="auth-notice">
        Письмо может попасть в «Спам». Если его нет через пару минут,
        отправьте ещё раз.
      </p>

      {sentAgain && (
        <p className="form-hint" role="status">
          Письмо отправлено ещё раз.
        </p>
      )}

      {error !== null && (
        <p className="form-hint form-hint--error" role="alert">
          {error}
        </p>
      )}

      <div className="auth-actions">
        <button
          type="button"
          className="button button--primary auth-action"
          onClick={() => void handleResend()}
          disabled={isCoolingDown || isResending}
          aria-busy={isResending}
        >
          {isCoolingDown
            ? `Повторить через ${remaining} с`
            : isResending
              ? 'Отправляем…'
              : 'Отправить ещё раз'}
        </button>
      </div>

      <div className="auth-links">
        <button
          type="button"
          className="auth-link"
          onClick={onChangeEmail}
          disabled={isResending}
        >
          Изменить почту
        </button>
        <span className="auth-links__dot" aria-hidden="true">
          ·
        </span>
        <button
          type="button"
          className="auth-link"
          onClick={onSignIn}
          disabled={isResending}
        >
          Войти
        </button>
      </div>
    </div>
  )
}
