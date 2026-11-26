import { useEffect, useRef, useState } from 'react'
import { displayNameFromEmail, initialOf } from '../../auth/identity'
import { ProfileSheet } from './ProfileSheet'

type AuthHeaderProps = {
  email: string
  onSignOut: () => Promise<void>
}

export function AuthHeader({ email, onSignOut }: AuthHeaderProps) {
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const profileButtonRef = useRef<HTMLButtonElement>(null)
  const wasProfileOpenRef = useRef(false)

  const name = displayNameFromEmail(email)

  useEffect(() => {
    if (wasProfileOpenRef.current && !isProfileOpen) {
      profileButtonRef.current?.focus()
    }

    wasProfileOpenRef.current = isProfileOpen
  }, [isProfileOpen])

  async function handleSignOut() {
    await onSignOut()
    setIsProfileOpen(false)
  }

  return (
    <>
      <button
        ref={profileButtonRef}
        type="button"
        className="app-header__auth app-header__auth--profile"
        aria-haspopup="dialog"
        aria-label={`Профиль: ${name}, ${email}`}
        onClick={() => setIsProfileOpen(true)}
      >
        <span className="auth-avatar" aria-hidden="true">
          {initialOf(name)}
        </span>
      </button>

      {isProfileOpen && (
        <ProfileSheet
          email={email}
          onClose={() => setIsProfileOpen(false)}
          onSignOut={handleSignOut}
        />
      )}
    </>
  )
}

export default AuthHeader
