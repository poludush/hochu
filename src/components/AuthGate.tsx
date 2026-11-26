import { useState } from 'react'
import { AuthSheet } from './auth/AuthSheet'

type AuthGateProps = {
  checking?: boolean
  notice?: string | null
  onSignIn: (email: string, password: string) => Promise<void>
}

export function AuthGate({
  checking = false,
  notice = null,
  onSignIn,
}: AuthGateProps) {
  const [isAuthOpen, setIsAuthOpen] = useState(false)

  return (
    <div className="app">
      <div className="app__inner">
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
            <div className="auth-gate__card">
              <h2 className="auth-gate__title" id="auth-gate-title">
                Войдите в аккаунт
              </h2>
              <p className="auth-gate__text">
                Желания хранятся в аккаунте и доступны на всех устройствах.
                Вход — по почте и паролю.
              </p>

              {notice !== null && (
                <p className="auth-gate__notice" role="status">
                  {notice}
                </p>
              )}

              <button
                type="button"
                className="button button--primary auth-gate__action"
                onClick={() => setIsAuthOpen(true)}
              >
                Войти
              </button>
            </div>
          </section>
        )}
      </div>

      {isAuthOpen && (
        <AuthSheet onClose={() => setIsAuthOpen(false)} onSignIn={onSignIn} />
      )}
    </div>
  )
}
