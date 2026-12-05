import { useRef, useState, type FormEvent } from 'react'
import { MIN_PASSWORD_LENGTH, isValidPassword } from '../../auth/identity'

type SetPasswordFormProps = {
  onSubmit: (password: string) => Promise<void>
}

export function SetPasswordForm({ onSubmit }: SetPasswordFormProps) {
  const passwordRef = useRef<HTMLInputElement>(null)
  const repeatRef = useRef<HTMLInputElement>(null)

  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [repeatError, setRepeatError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (isSubmitting) {
      return
    }

    const nextPasswordError =
      password.length === 0
        ? 'Введите пароль'
        : !isValidPassword(password)
          ? `Пароль должен быть не короче ${MIN_PASSWORD_LENGTH} символов`
          : null
    const nextRepeatError =
      repeat.length === 0
        ? 'Повторите пароль'
        : repeat !== password
          ? 'Пароли не совпадают'
          : null

    setPasswordError(nextPasswordError)
    setRepeatError(nextRepeatError)
    setError(null)

    if (nextPasswordError !== null) {
      passwordRef.current?.focus()
      return
    }

    if (nextRepeatError !== null) {
      repeatRef.current?.focus()
      return
    }

    setIsSubmitting(true)

    try {
      await onSubmit(password)
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Не удалось сохранить пароль. Попробуйте снова.',
      )
      requestAnimationFrame(() => passwordRef.current?.focus())
    } finally {
      setIsSubmitting(false)
    }
  }

  const invalidClass = (hasError: boolean) =>
    hasError
      ? 'form-input auth-input shadow-[0_0_0_2px_var(--danger)]'
      : 'form-input auth-input'

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <div className="form-field">
        <label className="form-label" htmlFor="recovery-password">
          Новый пароль
        </label>
        <input
          ref={passwordRef}
          id="recovery-password"
          className={invalidClass(passwordError !== null)}
          type="password"
          autoComplete="new-password"
          value={password}
          aria-invalid={passwordError !== null}
          aria-describedby="recovery-password-hint"
          disabled={isSubmitting}
          onChange={(event) => {
            const nextPassword = event.target.value
            setPassword(nextPassword)
            setPasswordError(null)
            setError(null)

            if (repeat.length > 0) {
              setRepeatError(
                nextPassword === repeat ? null : 'Пароли не совпадают',
              )
            }
          }}
          onBlur={() => {
            if (password.length > 0 && !isValidPassword(password)) {
              setPasswordError(
                `Пароль должен быть не короче ${MIN_PASSWORD_LENGTH} символов`,
              )
            }
          }}
        />
        <p
          id="recovery-password-hint"
          className={
            passwordError === null ? 'form-hint' : 'form-hint form-hint--error'
          }
          aria-live="polite"
        >
          {passwordError ?? `Не короче ${MIN_PASSWORD_LENGTH} символов`}
        </p>
      </div>

      <div className="form-field">
        <label className="form-label" htmlFor="recovery-repeat">
          Повторите пароль
        </label>
        <input
          ref={repeatRef}
          id="recovery-repeat"
          className={invalidClass(repeatError !== null)}
          type="password"
          autoComplete="new-password"
          value={repeat}
          aria-invalid={repeatError !== null}
          aria-describedby="recovery-repeat-hint"
          disabled={isSubmitting}
          onChange={(event) => {
            setRepeat(event.target.value)
            setRepeatError(null)
            setError(null)
          }}
          onBlur={() => {
            if (repeat.length === 0) {
              return
            }

            setRepeatError(repeat === password ? null : 'Пароли не совпадают')
          }}
        />
        <p
          id="recovery-repeat-hint"
          className={
            repeatError === null ? 'form-hint' : 'form-hint form-hint--error'
          }
          aria-live="polite"
        >
          {repeatError ?? ''}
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
          {isSubmitting ? 'Сохраняем…' : 'Сохранить пароль'}
        </button>
      </div>
    </form>
  )
}
