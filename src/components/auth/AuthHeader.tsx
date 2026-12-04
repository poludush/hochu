import { useEffect, useRef, useState } from 'react'
import { initialOf } from '../../auth/identity'
import { ProfileSheet } from './ProfileSheet'

type AuthHeaderProps = {
  name: string
  email: string
  onSignOut: () => Promise<void>
}

export function AuthHeader({ name, email, onSignOut }: AuthHeaderProps) {
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const profileButtonRef = useRef<HTMLButtonElement>(null)
  const wasProfileOpenRef = useRef(false)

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
          name={name}
          email={email}
          onClose={() => setIsProfileOpen(false)}
          onSignOut={handleSignOut}
        />
      )}
    </>
  )
}

export default AuthHeader
