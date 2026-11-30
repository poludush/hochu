import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type SyntheticEvent,
} from 'react'
import { displayNameFromEmail, initialOf } from '../../auth/identity'

type ProfileSheetProps = {
  email: string
  onClose: () => void
  onSignOut: () => Promise<void>
}

export function ProfileSheet({ email, onClose, onSignOut }: ProfileSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const confirmHeadingRef = useRef<HTMLHeadingElement>(null)
  const signOutButtonRef = useRef<HTMLButtonElement>(null)
  const hasConfirmedRef = useRef(false)
  const [isConfirming, setIsConfirming] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const name = displayNameFromEmail(email)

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

    headingRef.current?.focus()

    return () => {
      document.body.style.overflow = previousOverflow

      if (dialog.open) {
        dialog.close()
      }
    }
  }, [])

  useEffect(() => {
    if (isConfirming) {
      confirmHeadingRef.current?.focus({ preventScroll: true })
      return
    }

    if (hasConfirmedRef.current) {
      signOutButtonRef.current?.focus({ preventScroll: true })
      hasConfirmedRef.current = false
    }
  }, [isConfirming])

  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault()
    onClose()
  }

  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) {
      onClose()
    }
  }

  async function handleSignOut() {
    if (isSigningOut) {
      return
    }

    setIsSigningOut(true)
    setError(null)

    try {
      await onSignOut()
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Не удалось выйти. Попробуйте снова.',
      )
      setIsSigningOut(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="sheet sheet--auth"
      aria-labelledby="profile-title"
      onCancel={handleCancel}
      onClick={handleClick}
    >
      <div className="sheet__panel auth-panel">
        <h2
          ref={headingRef}
          id="profile-title"
          className="auth-title"
          tabIndex={-1}
        >
          Профиль
        </h2>

        <div className="auth-profile">
          <span className="auth-avatar" aria-hidden="true">
            {initialOf(name)}
          </span>
          <div className="auth-profile__text">
            <p className="auth-profile__name">{name}</p>
            <p className="auth-profile__email">{email}</p>
          </div>
        </div>

        <p className="auth-notice">
          Желания хранятся в аккаунте. Войдите с этой почтой на другом
          устройстве, чтобы увидеть тот же каталог.
        </p>

        {error !== null && (
          <p className="form-hint form-hint--error" role="alert">
            {error}
          </p>
        )}

        {isConfirming ? (
          <>
            <h3
              ref={confirmHeadingRef}
              className="auth-question"
              tabIndex={-1}
            >
              Выйти из аккаунта?
            </h3>
            <p className="auth-subtitle">
              Желания останутся в аккаунте. Чтобы снова увидеть каталог, нужно
              будет войти заново.
            </p>
            <div className="auth-actions">
              <button
                type="button"
                className="button button--outline auth-action"
                onClick={() => void handleSignOut()}
                disabled={isSigningOut}
                aria-busy={isSigningOut}
              >
                {isSigningOut ? 'Выходим…' : 'Выйти'}
              </button>
              <button
                type="button"
                className="button button--primary auth-action"
                onClick={() => setIsConfirming(false)}
                disabled={isSigningOut}
              >
                Отмена
              </button>
            </div>
          </>
        ) : (
          <div className="auth-actions">
            <button
              ref={signOutButtonRef}
              type="button"
              className="button button--outline auth-action"
              onClick={() => {
                hasConfirmedRef.current = true
                setIsConfirming(true)
              }}
            >
              Выйти
            </button>
            <button
              type="button"
              className="button button--ghost auth-action"
              onClick={onClose}
            >
              Закрыть
            </button>
          </div>
        )}
      </div>
    </dialog>
  )
}
