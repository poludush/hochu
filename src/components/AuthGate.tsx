import { useEffect, useRef, useState } from 'react'
import type { SignUpResult } from '../auth/useAuth'
import { CheckEmailView } from './auth/CheckEmailView'
import { ResetPasswordForm } from './auth/ResetPasswordForm'
import { SetPasswordForm } from './auth/SetPasswordForm'
import { SignInForm } from './auth/SignInForm'
import { SignUpForm } from './auth/SignUpForm'

type AuthMode =
  | 'sign-in'
  | 'sign-up'
  | 'check-email'
  | 'reset-request'
  | 'reset-sent'

type AuthGateProps = {
  checking?: boolean
  notice?: string | null
  linkError?: string | null
  onDismissLinkError?: () => void
  /** Пользователь пришёл по ссылке восстановления и задаёт новый пароль. */
  recovery?: boolean
  recoveryEmail?: string
  onSignIn: (email: string, password: string) => Promise<void>
  onSignUp: (
    email: string,
    password: string,
    name: string,
  ) => Promise<SignUpResult>
  onResend: (email: string) => Promise<void>
  onRequestPasswordReset: (email: string) => Promise<void>
  onUpdatePassword: (password: string) => Promise<void>
  onFinishRecovery: () => void
}

export function AuthGate({
  checking = false,
  notice = null,
  linkError = null,
  onDismissLinkError,
  recovery = false,
  recoveryEmail = '',
  onSignIn,
  onSignUp,
  onResend,
  onRequestPasswordReset,
  onUpdatePassword,
  onFinishRecovery,
}: AuthGateProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const previousModeRef = useRef<AuthMode>('sign-in')

  const [mode, setMode] = useState<AuthMode>('sign-in')
  const [email, setEmail] = useState('')
  const [cooldown, setCooldown] = useState(true)
  const [recoveryDone, setRecoveryDone] = useState(false)

  useEffect(() => {
    if (previousModeRef.current === mode) {
      return
    }

    previousModeRef.current = mode

    // На шаге с формой фокус сразу на первом поле: можно печатать
    // и он гарантированно виден на маленьком экране. На экране
    // «Проверьте почту» полей нет — фокусируем заголовок, чтобы
    // screen reader объявил новый экран.
    if (mode === 'check-email' || mode === 'reset-sent') {
      headingRef.current?.focus()
      return
    }

    cardRef.current?.querySelector<HTMLInputElement>('input')?.focus()
  }, [mode])

  useEffect(() => {
    if (!recovery || checking) {
      return
    }

    // Восстановление: сначала поле нового пароля, после успеха —
    // заголовок «Пароль обновлён».
    if (recoveryDone) {
      headingRef.current?.focus()
      return
    }

    cardRef.current?.querySelector<HTMLInputElement>('input')?.focus()
  }, [checking, recovery, recoveryDone])

  async function handleSignUp(
    nextEmail: string,
    password: string,
    name: string,
  ) {
    const result = await onSignUp(nextEmail, password, name)

    if (result === 'check-email') {
      setEmail(nextEmail)
      setCooldown(true)
      setMode('check-email')
    }
  }

  async function handleResetRequest(nextEmail: string) {
    await onRequestPasswordReset(nextEmail)
    setEmail(nextEmail)
    setCooldown(true)
    setMode('reset-sent')
  }

  async function handleUpdatePassword(password: string) {
    await onUpdatePassword(password)
    setRecoveryDone(true)
  }

  const heading = recovery
    ? recoveryDone
      ? 'Пароль обновлён'
      : 'Новый пароль'
    : mode === 'sign-in'
      ? 'Войдите в аккаунт'
      : mode === 'sign-up'
        ? 'Регистрация'
        : mode === 'reset-request'
          ? 'Восстановление пароля'
          : 'Проверьте почту'

  return (
    <div className="app">
      <div className="app__inner app__inner--auth">
        <header className="app-header">
          <h1 className="app-header__title">Хочу попробовать</h1>
        </header>

        {checking ? (
          <div className="auth-gate" aria-busy="true">
            <div className="auth-gate__card">
              <div className="skeleton-card skeleton-card--short" />
              <p className="auth-gate__text">Проверяем вход…</p>
            </div>
          </div>
        ) : (
          <section className="auth-gate" aria-labelledby="auth-gate-title">
            <div ref={cardRef} className="auth-gate__card">
              <h2
                ref={headingRef}
                className="auth-gate__title"
                id="auth-gate-title"
                tabIndex={-1}
              >
                {heading}
              </h2>

              {!recovery && mode === 'sign-in' && (
                <p className="auth-gate__text">
                  Желания хранятся в аккаунте и доступны на всех устройствах.
                </p>
              )}

              {!recovery && mode === 'sign-up' && (
                <p className="auth-gate__text">
                  Создайте аккаунт — желания сохранятся на всех устройствах.
                </p>
              )}

              {!recovery && mode === 'reset-request' && (
                <p className="auth-gate__text">
                  Укажите почту аккаунта — отправим ссылку для нового пароля.
                </p>
              )}

              {recovery && !recoveryDone && (
                <p className="auth-gate__text">
                  {recoveryEmail.length > 0 ? (
                    <>
                      Придумайте новый пароль для аккаунта{' '}
                      <strong>{recoveryEmail}</strong>.
                    </>
                  ) : (
                    'Придумайте новый пароль для аккаунта.'
                  )}
                </p>
              )}

              {recovery && recoveryDone && (
                <p className="auth-gate__text">
                  Теперь можно пользоваться аккаунтом с новым паролем.
                </p>
              )}

              {!recovery && mode === 'sign-in' && linkError !== null && (
                <div className="auth-gate__notice" role="status">
                  <p>{linkError}</p>
                  {onDismissLinkError !== undefined && (
                    <button
                      type="button"
                      className="auth-link"
                      onClick={onDismissLinkError}
                    >
                      Понятно
                    </button>
                  )}
                </div>
              )}

              {!recovery && mode === 'sign-in' && notice !== null && (
                <p className="auth-gate__notice" role="status">
                  {notice}
                </p>
              )}

              {!recovery && mode === 'sign-in' && (
                <SignInForm
                  initialEmail={email}
                  onSignIn={onSignIn}
                  onSwitchToSignUp={(nextEmail) => {
                    setEmail(nextEmail)
                    setMode('sign-up')
                  }}
                  onEmailNotConfirmed={(nextEmail) => {
                    setEmail(nextEmail)
                    setCooldown(false)
                    setMode('check-email')
                  }}
                  onForgotPassword={(nextEmail) => {
                    setEmail(nextEmail)
                    setMode('reset-request')
                  }}
                />
              )}

              {!recovery && mode === 'sign-up' && (
                <SignUpForm
                  initialEmail={email}
                  onSignUp={handleSignUp}
                  onSwitchToSignIn={(nextEmail) => {
                    setEmail(nextEmail)
                    setMode('sign-in')
                  }}
                />
              )}

              {!recovery && mode === 'check-email' && (
                <CheckEmailView
                  email={email}
                  initialCooldown={cooldown}
                  onResend={onResend}
                  onChangeEmail={() => setMode('sign-up')}
                  onSignIn={() => setMode('sign-in')}
                />
              )}

              {!recovery && mode === 'reset-request' && (
                <ResetPasswordForm
                  initialEmail={email}
                  onRequest={handleResetRequest}
                  onSwitchToSignIn={(nextEmail) => {
                    setEmail(nextEmail)
                    setMode('sign-in')
                  }}
                />
              )}

              {!recovery && mode === 'reset-sent' && (
                <CheckEmailView
                  email={email}
                  kind="recovery"
                  initialCooldown={cooldown}
                  onResend={onRequestPasswordReset}
                  onChangeEmail={() => setMode('reset-request')}
                  onSignIn={() => setMode('sign-in')}
                />
              )}

              {recovery && !recoveryDone && (
                <SetPasswordForm onSubmit={handleUpdatePassword} />
              )}

              {recovery && recoveryDone && (
                <div className="auth-actions">
                  <button
                    type="button"
                    className="button button--primary auth-action"
                    onClick={onFinishRecovery}
                  >
                    Продолжить
                  </button>
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
