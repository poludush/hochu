import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
  type SyntheticEvent,
} from 'react'
import {
  MIN_PASSWORD_LENGTH,
  isValidEmail,
  isValidPassword,
  normalizeEmail,
} from '../../auth/identity'

type AuthSheetProps = {
  initialEmail?: string
  onSignIn: (email: string, password: string) => Promise<void>
  onClose: () => void
}

export function AuthSheet({
  initialEmail = '',
  onSignIn,
  onClose,
}: AuthSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  const [email, setEmail] = useState(initialEmail)
  const [password, setPassword] = useState('')
  const [emailError, setEmailError] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const focusPasswordAfterSubmit = useRef(false)

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog) {
      return
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    if (!dialog.open) {
      dialog.showModal()
    }

    return () => {
      document.body.style.overflow = previousOverflow

      if (dialog.open) {
        dialog.close()
      }
    }
  }, [])

  useEffect(() => {
    emailRef.current?.focus()
  }, [])

  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault()
    onClose()
  }

  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) {
      onClose()
    }
  }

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

    setEmailError(nextEmailError)
    setPasswordError(nextPasswordError)
    setError(null)

    if (nextEmailError !== null) {
      emailRef.current?.focus()
      return
    }

    if (nextPasswordError !== null) {
      passwordRef.current?.focus()
      return
    }

    setIsSubmitting(true)

    try {
      await onSignIn(normalized, password)
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Не удалось войти. Попробуйте снова.',
      )
      // Поля заблокированы на время запроса: вернуть фокус можно только
      // после снятия disabled, иначе браузер оставит его на body.
      focusPasswordAfterSubmit.current = true
    } finally {
      setIsSubmitting(false)

      if (focusPasswordAfterSubmit.current) {
        focusPasswordAfterSubmit.current = false
        requestAnimationFrame(() => passwordRef.current?.focus())
      }
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="sheet sheet--auth"
      aria-labelledby="auth-title"
      onCancel={handleCancel}
      onClick={handleClick}
    >
      <div className="sheet__panel auth-panel">
        <div className="auth-lead">
          <h2 id="auth-title" className="auth-title" tabIndex={-1}>
            Войти
          </h2>
          <p className="auth-notice">
            Вход по почте и паролю. Желания хранятся в аккаунте и доступны на
            всех устройствах.
          </p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label className="form-label" htmlFor="auth-email">
              Почта
            </label>
            <input
              ref={emailRef}
              id="auth-email"
              className={
                emailError === null
                  ? 'form-input auth-input'
                  : 'form-input auth-input shadow-[0_0_0_2px_var(--danger)]'
              }
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="name@mail.ru"
              value={email}
              aria-invalid={emailError !== null}
              aria-describedby="auth-email-hint"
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
              id="auth-email-hint"
              className={
                emailError === null
                  ? 'form-hint'
                  : 'form-hint form-hint--error'
              }
              aria-live="polite"
            >
              {emailError ?? ''}
            </p>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="auth-password">
              Пароль
            </label>
            <input
              ref={passwordRef}
              id="auth-password"
              className={
                passwordError === null
                  ? 'form-input auth-input'
                  : 'form-input auth-input shadow-[0_0_0_2px_var(--danger)]'
              }
              type="password"
              autoComplete="current-password"
              value={password}
              aria-invalid={passwordError !== null}
              aria-describedby="auth-password-hint"
              disabled={isSubmitting}
              onChange={(event) => {
                setPassword(event.target.value)
                setPasswordError(null)
                setError(null)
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
              id="auth-password-hint"
              className={
                passwordError === null
                  ? 'form-hint'
                  : 'form-hint form-hint--error'
              }
              aria-live="polite"
            >
              {passwordError ?? ''}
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
              {isSubmitting ? 'Входим…' : 'Войти'}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  )
}
