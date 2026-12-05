import { useRef, useState, type FormEvent } from 'react'
import { isValidEmail, normalizeEmail } from '../../auth/identity'

type ResetPasswordFormProps = {
  initialEmail?: string
  onRequest: (email: string) => Promise<void>
  onSwitchToSignIn: (email: string) => void
}

export function ResetPasswordForm({
  initialEmail = '',
  onRequest,
  onSwitchToSignIn,
}: ResetPasswordFormProps) {
  const emailRef = useRef<HTMLInputElement>(null)

  const [email, setEmail] = useState(initialEmail)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (isSubmitting) {
      return
    }

    const normalized = normalizeEmail(email)
    const nextEmailError =
      normalized.length === 0
        ? 'Введите почту'
        : !isValidEmail(normalized)
          ? 'Проверьте адрес: похоже, в нём опечатка'
          : null

    setEmailError(nextEmailError)
    setError(null)

    if (nextEmailError !== null) {
      emailRef.current?.focus()
      return
    }

    setIsSubmitting(true)

    try {
      await onRequest(normalized)
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Не удалось отправить письмо. Попробуйте снова.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <div className="form-field">
        <label className="form-label" htmlFor="reset-email">
          Почта
        </label>
        <input
          ref={emailRef}
          id="reset-email"
          className={
            emailError === null
              ? 'form-input auth-input'
              : 'form-input auth-input shadow-[0_0_0_2px_var(--danger)]'
          }
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="name@example.com"
          value={email}
          aria-invalid={emailError !== null}
          aria-describedby="reset-email-hint"
          disabled={isSubmitting}
          onChange={(event) => {
            setEmail(event.target.value)
            setEmailError(null)
            setError(null)
          }}
          onBlur={() => {
            if (email.trim().length > 0 && !isValidEmail(email)) {
              setEmailError('Проверьте адрес: похоже, в нём опечатка')
            }
          }}
        />
        <p
          id="reset-email-hint"
          className={
            emailError === null ? 'form-hint' : 'form-hint form-hint--error'
          }
          aria-live="polite"
        >
          {emailError ?? ''}
        </p>
      </div>

      {error !== null && (
        <p className="form-hint form-hint--error" role="alert">
          {error}
        </p>
      )}

      <div className="auth-actions">
        <button
          type="submit"
          className="button button--primary auth-action"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
        >
          {isSubmitting ? 'Отправляем…' : 'Отправить ссылку'}
        </button>
      </div>

      <p className="auth-switch-row">
        Вспомнили пароль?{' '}
        <button
          type="button"
          className="auth-switch"
          onClick={() => onSwitchToSignIn(normalizeEmail(email))}
          disabled={isSubmitting}
        >
          Войти
        </button>
      </p>
    </form>
  )
}
