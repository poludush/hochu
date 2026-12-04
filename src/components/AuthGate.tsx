import { useEffect, useRef, useState } from 'react'
import type { SignUpResult } from '../auth/useAuth'
import { CheckEmailView } from './auth/CheckEmailView'
import { SignInForm } from './auth/SignInForm'
import { SignUpForm } from './auth/SignUpForm'

type AuthMode = 'sign-in' | 'sign-up' | 'check-email'

type AuthGateProps = {
  checking?: boolean
  notice?: string | null
  linkError?: string | null
  onDismissLinkError?: () => void
  onSignIn: (email: string, password: string) => Promise<void>
  onSignUp: (email: string, password: string, name: string) => Promise<SignUpResult>
  onResend: (email: string) => Promise<void>
}

export function AuthGate({
  checking = false,
  notice = null,
  linkError = null,
  onDismissLinkError,
  onSignIn,
  onSignUp,
  onResend,
}: AuthGateProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const previousModeRef = useRef<AuthMode>('sign-in')

  const [mode, setMode] = useState<AuthMode>('sign-in')
  const [email, setEmail] = useState('')
  const [cooldown, setCooldown] = useState(true)

  useEffect(() => {
    if (previousModeRef.current === mode) {
      return
    }

    previousModeRef.current = mode

    // На шаге с формой фокус сразу на первом поле: можно печатать
    // и он гарантированно виден на маленьком экране. На экране
    // «Проверьте почту» полей нет — фокусируем заголовок, чтобы
    // screen reader объявил новый экран.
    if (mode === 'check-email') {
      headingRef.current?.focus()
      return
    }

    cardRef.current?.querySelector<HTMLInputElement>('input')?.focus()
  }, [mode])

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
                {mode === 'sign-in'
                  ? 'Войдите в аккаунт'
                  : mode === 'sign-up'
                    ? 'Регистрация'
                    : 'Проверьте почту'}
              </h2>

              {mode === 'sign-in' && (
                <p className="auth-gate__text">
                  Желания хранятся в аккаунте и доступны на всех устройствах.
                </p>
              )}

              {mode === 'sign-up' && (
                <p className="auth-gate__text">
                  Создайте аккаунт — желания сохранятся на всех устройствах.
                </p>
              )}

              {mode === 'sign-in' && linkError !== null && (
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

              {mode === 'sign-in' && notice !== null && (
                <p className="auth-gate__notice" role="status">
                  {notice}
                </p>
              )}

              {mode === 'sign-in' && (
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
                />
              )}

              {mode === 'sign-up' && (
                <SignUpForm
                  initialEmail={email}
                  onSignUp={handleSignUp}
                  onSwitchToSignIn={(nextEmail) => {
                    setEmail(nextEmail)
                    setMode('sign-in')
                  }}
                />
              )}

              {mode === 'check-email' && (
                <CheckEmailView
                  email={email}
                  initialCooldown={cooldown}
                  onResend={onResend}
                  onChangeEmail={() => setMode('sign-up')}
                  onSignIn={() => setMode('sign-in')}
                />
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
