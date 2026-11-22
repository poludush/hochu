import { useCallback, useEffect, useRef, useState } from 'react'
import type { MockSession } from '../../auth/authStore'
import { initialOf } from '../../auth/mockAccounts'
import { useMockAuth } from '../../auth/useMockAuth'
import { AuthSheet } from './AuthSheet'
import { ProfileSheet } from './ProfileSheet'
import { Toast } from './Toast'

const TOAST_MS = 6000

type AuthHeaderProps = {
  count: number
}

export function AuthHeader({ count }: AuthHeaderProps) {
  const { session, signIn, signInWithGoogle, signOut } = useMockAuth()

  const [isAuthOpen, setIsAuthOpen] = useState(false)
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const authButtonRef = useRef<HTMLButtonElement>(null)
  const profileButtonRef = useRef<HTMLButtonElement>(null)
  const wasAuthOpenRef = useRef(false)
  const wasProfileOpenRef = useRef(false)
  const focusAfterAuthRef = useRef(false)

  useEffect(() => {
    if (wasAuthOpenRef.current && !isAuthOpen) {
      authButtonRef.current?.focus()
    }

    wasAuthOpenRef.current = isAuthOpen
  }, [isAuthOpen])

  useEffect(() => {
    if (wasProfileOpenRef.current && !isProfileOpen && session !== null) {
      profileButtonRef.current?.focus()
    }

    wasProfileOpenRef.current = isProfileOpen
  }, [isProfileOpen, session])

  useEffect(() => {
    if (!focusAfterAuthRef.current) {
      return
    }

    if (session === null) {
      authButtonRef.current?.focus()
    } else {
      profileButtonRef.current?.focus()
    }

    focusAfterAuthRef.current = false
  }, [session])

  useEffect(() => {
    if (toast === null) {
      return
    }

    const timer = window.setTimeout(() => setToast(null), TOAST_MS)
    return () => window.clearTimeout(timer)
  }, [toast])

  const handleSignedIn = useCallback((next: MockSession) => {
    focusAfterAuthRef.current = true
    setIsAuthOpen(false)
    setToast(`Вы вошли как ${next.email}`)
  }, [])

  const handleSignOut = useCallback(() => {
    focusAfterAuthRef.current = true
    signOut()
    setIsProfileOpen(false)
    setToast('Вы вышли. Желания остались на устройстве')
  }, [signOut])

  function handleCloseAuth() {
    setIsAuthOpen(false)
  }

  function handleCloseProfile() {
    setIsProfileOpen(false)
  }

  return (
    <>
      {session === null ? (
        <button
          ref={authButtonRef}
          type="button"
          className="app-header__auth"
          aria-haspopup="dialog"
          onClick={() => setIsAuthOpen(true)}
        >
          Войти
        </button>
      ) : (
        <button
          ref={profileButtonRef}
          type="button"
          className="app-header__auth app-header__auth--profile"
          aria-haspopup="dialog"
          aria-label={`Профиль: ${session.name}, ${session.email}`}
          onClick={() => setIsProfileOpen(true)}
        >
          <span className="auth-avatar" aria-hidden="true">
            {initialOf(session.name)}
          </span>
        </button>
      )}

      {isAuthOpen && (
        <AuthSheet
          onClose={handleCloseAuth}
          onSignIn={signIn}
          onSignInWithGoogle={signInWithGoogle}
          onSignedIn={handleSignedIn}
        />
      )}

      {isProfileOpen && session !== null && (
        <ProfileSheet
          session={session}
          onClose={handleCloseProfile}
          onSignOut={handleSignOut}
        />
      )}

      {toast !== null && <Toast message={toast} aboveFab={count > 0} />}
    </>
  )
}

export default AuthHeader
