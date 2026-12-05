import { useRef, useState, type FormEvent } from 'react'
import {
  MAX_NAME_LENGTH,
  MIN_PASSWORD_LENGTH,
  isValidEmail,
  isValidPassword,
  normalizeEmail,
  normalizeName,
} from '../../auth/identity'

type SignUpFormProps = {
  initialEmail?: string
  onSignUp: (email: string, password: string, name: string) => Promise<void>
  onSwitchToSignIn: (email: string) => void
}

export function SignUpForm({
  initialEmail = '',
  onSignUp,
  onSwitchToSignIn,
}: SignUpFormProps) {
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const repeatRef = useRef<HTMLInputElement>(null)

  const [name, setName] = useState('')
  const [email, setEmail] = useState(initialEmail)
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [emailError, setEmailError] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [repeatError, setRepeatError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const focusAfterSubmit = useRef<'password' | 'repeat' | null>(null)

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

    setEmailError(nextEmailError)
    setPasswordError(nextPasswordError)
    setRepeatError(nextRepeatError)
    setError(null)

    if (nextEmailError !== null) {
      emailRef.current?.focus()
      return
    }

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
      await onSignUp(normalized, password, normalizeName(name))
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Не удалось зарегистрироваться. Попробуйте снова.',
      )
      focusAfterSubmit.current = 'password'
    } finally {
      setIsSubmitting(false)

      const target = focusAfterSubmit.current
      focusAfterSubmit.current = null

      if (target !== null) {
        requestAnimationFrame(() => {
          if (target === 'repeat') {
            repeatRef.current?.focus()
          } else {
            passwordRef.current?.focus()
          }
        })
      }
    }
  }

  const invalidClass = (hasError: boolean) =>
    hasError
      ? 'form-input auth-input shadow-[0_0_0_2px_var(--danger)]'
      : 'form-input auth-input'

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <div className="form-field">
        <label className="form-label" htmlFor="signup-name">
          Имя
        </label>
        <input
          id="signup-name"
          className="form-input auth-input"
          type="text"
          autoComplete="name"
          maxLength={MAX_NAME_LENGTH}
          value={name}
          aria-describedby="signup-name-hint"
          disabled={isSubmitting}
          onChange={(event) => {
            setName(event.target.value)
            setError(null)
          }}
        />
        <p id="signup-name-hint" className="form-hint">
          Необязательно — для профиля
        </p>
      </div>

      <div className="form-field">
        <label className="form-label" htmlFor="signup-email">
          Почта
        </label>
        <input
          ref={emailRef}
          id="signup-email"
          className={invalidClass(emailError !== null)}
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="name@example.com"
          value={email}
          aria-invalid={emailError !== null}
          aria-describedby="signup-email-hint"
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
          id="signup-email-hint"
          className={
            emailError === null ? 'form-hint' : 'form-hint form-hint--error'
          }
          aria-live="polite"
        >
          {emailError ?? ''}
        </p>
      </div>

      <div className="form-field">
        <label className="form-label" htmlFor="signup-password">
          Пароль
        </label>
        <input
          ref={passwordRef}
          id="signup-password"
          className={invalidClass(passwordError !== null)}
          type="password"
          autoComplete="new-password"
          value={password}
          aria-invalid={passwordError !== null}
          aria-describedby="signup-password-hint"
          disabled={isSubmitting}
          onChange={(event) => {
            const nextPassword = event.target.value
            setPassword(nextPassword)
            setPasswordError(null)
            setError(null)

            // Повтор уже заполнен: держим его ошибку в актуальном
            // состоянии, чтобы сообщение не оставалось устаревшим.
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
          id="signup-password-hint"
          className={
            passwordError === null ? 'form-hint' : 'form-hint form-hint--error'
          }
          aria-live="polite"
        >
          {passwordError ?? `Не короче ${MIN_PASSWORD_LENGTH} символов`}
        </p>
      </div>

      <div className="form-field">
        <label className="form-label" htmlFor="signup-repeat">
          Повторите пароль
        </label>
        <input
          ref={repeatRef}
          id="signup-repeat"
          className={invalidClass(repeatError !== null)}
          type="password"
          autoComplete="new-password"
          value={repeat}
          aria-invalid={repeatError !== null}
          aria-describedby="signup-repeat-hint"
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

            setRepeatError(
              repeat === password ? null : 'Пароли не совпадают',
            )
          }}
        />
        <p
          id="signup-repeat-hint"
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
          {isSubmitting ? 'Регистрируем…' : 'Зарегистрироваться'}
        </button>
      </div>

      <p className="auth-switch-row">
        Уже есть аккаунт?{' '}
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
