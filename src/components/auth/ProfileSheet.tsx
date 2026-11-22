import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type SyntheticEvent,
} from 'react'
import type { MockSession } from '../../auth/authStore'
import { initialOf } from '../../auth/mockAccounts'

type ProfileSheetProps = {
  session: MockSession
  onClose: () => void
  onSignOut: () => void
}

export function ProfileSheet({ session, onClose, onSignOut }: ProfileSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [isConfirming, setIsConfirming] = useState(false)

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

  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault()
    onClose()
  }

  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) {
      onClose()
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
        <div className="auth-heading">
          <h2
            ref={headingRef}
            id="profile-title"
            className="auth-title"
            tabIndex={-1}
          >
            Профиль
          </h2>
          <span className="auth-badge">Демо</span>
        </div>

        <div className="auth-profile">
          <span className="auth-avatar" aria-hidden="true">
            {initialOf(session.name)}
          </span>
          <div className="auth-profile__text">
            <p className="auth-profile__name">{session.name}</p>
            <p className="auth-profile__email">{session.email}</p>
          </div>
        </div>

        <p className="auth-notice">
          Желания хранятся в этом браузере, а не в аккаунте: между
          устройствами ничего не синхронизируется.
        </p>

        {isConfirming ? (
          <>
            <h3 className="auth-question">Выйти из аккаунта?</h3>
            <p className="auth-subtitle">
              Это демо-вход: желания останутся на этом устройстве и не
              привязаны к аккаунту.
            </p>
            <div className="auth-actions">
              <button
                type="button"
                className="button button--outline auth-action"
                onClick={onSignOut}
              >
                Выйти
              </button>
              <button
                type="button"
                className="button button--primary auth-action"
                onClick={() => setIsConfirming(false)}
              >
                Отмена
              </button>
            </div>
          </>
        ) : (
          <div className="auth-actions">
            <button
              type="button"
              className="button button--outline auth-action"
              onClick={() => setIsConfirming(true)}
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
