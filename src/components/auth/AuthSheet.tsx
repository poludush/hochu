import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  type SyntheticEvent,
} from 'react'
import { MockAuthError, type MockSession } from '../../auth/authStore'
import {
  DEMO_CODE,
  GOOGLE_ACCOUNTS,
  MAX_ATTEMPTS,
  RESEND_SECONDS,
  attemptsWord,
  initialOf,
  isValidEmail,
  normalizeEmail,
  simulateGoogleConnect,
  simulateSendCode,
  simulateVerifyCode,
  type MockGoogleAccount,
} from '../../auth/mockAccounts'

type Step = 'method' | 'email' | 'code' | 'google'

const STEP_TITLES: Record<Step, string> = {
  method: 'Войти',
  email: 'Войти',
  code: 'Введите код',
  google: 'Выберите аккаунт',
}

const DEMO_NOTICE =
  'Демо-вход, а не настоящая авторизация: письма не отправляются, аккаунт не проверяется, Google не открывается, сессию можно подделать. Подойдёт любой адрес — настоящую почту вводить не нужно.'

type AuthSheetProps = {
  onClose: () => void
  onSignIn: (email: string) => Promise<MockSession>
  onSignInWithGoogle: (account: MockGoogleAccount) => Promise<MockSession>
  onSignedIn: (session: MockSession) => void
}

function messageOf(error: unknown, fallback: string): string {
  return error instanceof MockAuthError ? error.message : fallback
}

/** Заголовок шага и метка «Демо» в одной строке. */
function StepHeading({
  headingRef,
  children,
}: {
  headingRef: RefObject<HTMLHeadingElement | null>
  children: ReactNode
}) {
  return (
    <div className="auth-heading">
      <h2 ref={headingRef} id="auth-title" className="auth-title" tabIndex={-1}>
        {children}
      </h2>
      <span className="auth-badge">Демо</span>
    </div>
  )
}

export function AuthSheet({
  onClose,
  onSignIn,
  onSignInWithGoogle,
  onSignedIn,
}: AuthSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const codeRef = useRef<HTMLInputElement>(null)

  const [step, setStep] = useState<Step>('method')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [isSending, setIsSending] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [isGoogleBusy, setIsGoogleBusy] = useState(false)
  const [attemptsLeft, setAttemptsLeft] = useState(MAX_ATTEMPTS)
  const [sentAt, setSentAt] = useState(0)
  const [cooldown, setCooldown] = useState(0)
  /** Адрес, к которому относится отсчёт: смена почты снимает ограничение. */
  const [cooldownEmail, setCooldownEmail] = useState('')
  const [isBlocked, setIsBlocked] = useState(false)
  /** Растёт после каждой неверной попытки: по нему возвращаем фокус в поле. */
  const [refocusTick, setRefocusTick] = useState(0)
  /** Ошибка относится к коду, а не к отправке письма. */
  const [codeError, setCodeError] = useState(false)

  /**
   * Отсчёт блокирует только повторную отправку на тот же адрес.
   * Изменили почту — это новая отправка, и ждать нечего.
   */
  const isCooldownActive =
    cooldown > 0 && normalizeEmail(email) === cooldownEmail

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
    if (step === 'email') {
      emailRef.current?.focus()
      return
    }

    if (step === 'code') {
      codeRef.current?.focus()
      return
    }

    headingRef.current?.focus()
  }, [step])

  useEffect(() => {
    if (refocusTick === 0 || step !== 'code' || isVerifying || isBlocked) {
      return
    }

    // Поле было disabled во время проверки: фокус возвращаем после перерисовки.
    codeRef.current?.focus()
  }, [refocusTick, step, isVerifying, isBlocked])

  useEffect(() => {
    if (cooldown <= 0) {
      return
    }

    const timer = window.setTimeout(() => {
      setCooldown((value) => Math.max(0, value - 1))
    }, 1000)

    return () => window.clearTimeout(timer)
  }, [cooldown])

  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault()
    onClose()
  }

  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) {
      onClose()
    }
  }

  function goBack() {
    setError(null)
    setCodeError(false)
    setStep('method')
  }

  async function handleSend() {
    const value = email.trim()

    // Enter в поле не должен обходить заблокированную кнопку.
    if (isSending || isCooldownActive) {
      return
    }

    if (value.length === 0) {
      setEmailError('Введите почту')
      emailRef.current?.focus()
      return
    }

    if (!isValidEmail(value)) {
      setEmailError('Проверьте адрес: похоже, в нём опечатка')
      emailRef.current?.focus()
      return
    }

    setEmailError(null)
    setError(null)
    setIsSending(true)

    try {
      await simulateSendCode(value)
      setEmail(value)
      setCode('')
      setAttemptsLeft(MAX_ATTEMPTS)
      setIsBlocked(false)
      setCodeError(false)
      setSentAt(Date.now())
      setCooldownEmail(normalizeEmail(value))
      setCooldown(RESEND_SECONDS)
      setStep('code')
    } catch (caught) {
      setError(messageOf(caught, 'Не удалось отправить код. Попробуйте снова.'))

      if (caught instanceof MockAuthError && caught.retryAfterMs !== null) {
        setCooldownEmail(normalizeEmail(value))
        setCooldown(Math.ceil(caught.retryAfterMs / 1000))
      }
    } finally {
      setIsSending(false)
    }
  }

  async function handleResend() {
    if (cooldown > 0 || isSending) {
      return
    }

    setError(null)
    setCodeError(false)
    setIsSending(true)

    try {
      await simulateSendCode(email)
      setCode('')
      setAttemptsLeft(MAX_ATTEMPTS)
      setIsBlocked(false)
      setSentAt(Date.now())
      setCooldownEmail(normalizeEmail(email))
      setCooldown(RESEND_SECONDS)
      codeRef.current?.focus()
    } catch (caught) {
      setError(messageOf(caught, 'Не удалось отправить код. Попробуйте снова.'))

      if (caught instanceof MockAuthError && caught.retryAfterMs !== null) {
        setCooldownEmail(normalizeEmail(email))
        setCooldown(Math.ceil(caught.retryAfterMs / 1000))
      }
    } finally {
      setIsSending(false)
    }
  }

  async function handleVerify(value: string) {
    if (isVerifying || isBlocked || value.length !== 6) {
      return
    }

    setIsVerifying(true)
    setError(null)

    try {
      const result = await simulateVerifyCode({
        code: value,
        sentAt,
        attemptsLeft,
      })

      if (result.status === 'ok') {
        const session = await onSignIn(email)
        onSignedIn(session)
        return
      }

      setCode('')

      if (result.status === 'wrong') {
        setAttemptsLeft(result.attemptsLeft)
        setCodeError(true)
        setError(
          `Код не подошёл. Осталось ${result.attemptsLeft} ${attemptsWord(result.attemptsLeft)}`,
        )
        setRefocusTick((tick) => tick + 1)
      }

      if (result.status === 'expired') {
        setIsBlocked(true)
        setCodeError(true)
        setCooldown(0)
        setError('Код истёк. Отправьте новый')
      }

      if (result.status === 'blocked') {
        setIsBlocked(true)
        setCodeError(true)
        setCooldown(0)
        setError('Слишком много попыток. Запросите новый код')
      }
    } catch (caught) {
      setError(messageOf(caught, 'Не удалось проверить код. Попробуйте снова.'))
    } finally {
      setIsVerifying(false)
    }
  }

  function handleCodeChange(event: ChangeEvent<HTMLInputElement>) {
    const digits = event.target.value.replace(/\D/g, '').slice(0, 6)
    setCode(digits)
    setError(null)
    setCodeError(false)

    if (digits.length === 6) {
      void handleVerify(digits)
    }
  }

  async function handleGoogle(account: MockGoogleAccount | null) {
    if (isGoogleBusy) {
      return
    }

    setIsGoogleBusy(true)
    setError(null)

    try {
      if (account === null) {
        throw new MockAuthError(
          'google-failed',
          'Не удалось подключиться. Попробуйте снова.',
        )
      }

      await simulateGoogleConnect()
      const session = await onSignInWithGoogle(account)
      onSignedIn(session)
    } catch (caught) {
      setError(messageOf(caught, 'Не удалось подключиться. Попробуйте снова.'))
      setStep('method')
    } finally {
      setIsGoogleBusy(false)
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
        {step !== 'method' && (
          <div className="auth-top">
            <button
              type="button"
              className="button button--ghost auth-back"
              onClick={goBack}
            >
              Назад
            </button>
          </div>
        )}

        <div className="auth-lead">
          <StepHeading headingRef={headingRef}>
            {STEP_TITLES[step]}
          </StepHeading>
          <p className="auth-notice">{DEMO_NOTICE}</p>
        </div>

        {step === 'method' && (
          <>
            {error !== null && (
              <p className="form-hint form-hint--error" role="alert">
                {error}
              </p>
            )}

            <div className="auth-actions">
              <button
                type="button"
                className="button button--primary auth-action"
                onClick={() => setStep('email')}
              >
                Получить код на почту
              </button>
              <button
                type="button"
                className="button button--outline auth-action"
                onClick={() => setStep('google')}
              >
                <GoogleMark />
                Продолжить с Google
              </button>
              <button
                type="button"
                className="button button--ghost auth-action"
                onClick={onClose}
              >
                Продолжить без аккаунта
              </button>
            </div>
          </>
        )}

        {step === 'email' && (
          <>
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
                placeholder="you@example.com"
                value={email}
                aria-invalid={emailError !== null}
                aria-describedby="auth-email-hint"
                onChange={(event) => {
                  setEmail(event.target.value)
                  setEmailError(null)
                }}
                onBlur={() => {
                  if (email.trim().length > 0 && !isValidEmail(email)) {
                    setEmailError('Проверьте адрес: похоже, в нём опечатка')
                  }
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    void handleSend()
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

            {error !== null && (
              <p className="form-hint form-hint--error" role="alert">
                {error}
              </p>
            )}

            <div className="auth-actions">
              <button
                type="button"
                className="button button--primary auth-action"
                onClick={() => void handleSend()}
                disabled={isSending || isCooldownActive}
                aria-busy={isSending}
              >
                {isSending
                  ? 'Отправляем…'
                  : isCooldownActive
                    ? `Повторить через ${cooldown} с`
                    : 'Получить код'}
              </button>
            </div>
          </>
        )}

        {step === 'code' && (
          <>
            <p className="auth-subtitle">Отправили на {email}</p>

            <div className="form-field">
              <label className="form-label" htmlFor="auth-code">
                Код из 6 цифр
              </label>
              <input
                ref={codeRef}
                id="auth-code"
                className="form-input auth-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                disabled={isVerifying || isBlocked}
                aria-invalid={codeError}
                aria-describedby={
                  codeError
                    ? 'auth-code-hint auth-code-error'
                    : 'auth-code-hint'
                }
                onChange={handleCodeChange}
              />
              <p id="auth-code-hint" className="form-hint">
                Демо-код: {DEMO_CODE}
              </p>
            </div>

            {error !== null && (
              <p
                id={codeError ? 'auth-code-error' : undefined}
                className="form-hint form-hint--error"
                role="alert"
              >
                {error}
              </p>
            )}

            <div className="auth-actions">
              <button
                type="button"
                className="button button--primary auth-action"
                onClick={() => void handleVerify(code)}
                disabled={code.length !== 6 || isVerifying || isBlocked}
                aria-busy={isVerifying}
              >
                {isVerifying ? 'Проверяем…' : 'Войти'}
              </button>
              <button
                type="button"
                className="button button--ghost auth-action"
                onClick={() => void handleResend()}
                disabled={cooldown > 0 || isSending}
              >
                {cooldown > 0
                  ? `Отправить ещё раз через ${cooldown} с`
                  : 'Отправить ещё раз'}
              </button>
            </div>
          </>
        )}

        {step === 'google' && (
          <>
            {error !== null && (
              <p className="form-hint form-hint--error" role="alert">
                {error}
              </p>
            )}

            <ul className="auth-accounts">
              {GOOGLE_ACCOUNTS.map((account) => (
                <li key={account.email}>
                  <button
                    type="button"
                    className="auth-account"
                    onClick={() => void handleGoogle(account)}
                    disabled={isGoogleBusy}
                  >
                    <span className="auth-avatar" aria-hidden="true">
                      {initialOf(account.name)}
                    </span>
                    <span className="auth-account__text">
                      <span className="auth-account__name">{account.name}</span>
                      <span className="auth-account__email">
                        {account.email}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            <div className="auth-actions">
              <button
                type="button"
                className="button button--ghost auth-action"
                onClick={() => void handleGoogle(null)}
                disabled={isGoogleBusy}
              >
                {isGoogleBusy ? 'Подключаемся…' : 'Смоделировать ошибку'}
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  )
}

function GoogleMark() {
  return (
    <svg
      className="button__icon"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" />
    </svg>
  )
}
