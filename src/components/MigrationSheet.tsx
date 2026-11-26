import {
  useEffect,
  useRef,
  type MouseEvent,
  type SyntheticEvent,
} from 'react'

type MigrationSheetProps = {
  kind: 'valid' | 'invalid'
  count: number
  error: string | null
  isMigrating: boolean
  onMigrate: () => void
  onDismiss: () => void
  onDownload: () => void
}

function desiresWord(count: number): string {
  const mod100 = count % 100
  const mod10 = count % 10

  if (mod100 >= 11 && mod100 <= 14) {
    return 'желаний'
  }
  if (mod10 === 1) {
    return 'желание'
  }
  if (mod10 >= 2 && mod10 <= 4) {
    return 'желания'
  }
  return 'желаний'
}

export function MigrationSheet({
  kind,
  count,
  error,
  isMigrating,
  onMigrate,
  onDismiss,
  onDownload,
}: MigrationSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)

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
    onDismiss()
  }

  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) {
      onDismiss()
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="sheet sheet--auth"
      aria-labelledby="migration-title"
      onCancel={handleCancel}
      onClick={handleClick}
    >
      <div className="sheet__panel auth-panel">
        <h2
          ref={headingRef}
          id="migration-title"
          className="auth-title"
          tabIndex={-1}
        >
          {kind === 'valid'
            ? 'Перенести желания?'
            : 'Локальные данные не читаются'}
        </h2>

        {kind === 'valid' ? (
          <p className="auth-notice">
            На этом устройстве есть {count} {desiresWord(count)}. Перенести их
            в аккаунт? Локальная копия останется на устройстве как аварийная.
          </p>
        ) : (
          <p className="auth-notice">
            В браузере остались сохранённые данные, но их формат повреждён или
            не поддерживается. Вход не блокируется: можно скачать копию и
            продолжить с пустым облачным каталогом. Локальная копия не будет
            изменена.
          </p>
        )}

        {error !== null && (
          <p className="form-hint form-hint--error" role="alert">
            {error}
          </p>
        )}

        <div className="auth-actions">
          {kind === 'valid' ? (
            <>
              <button
                type="button"
                className="button button--primary auth-action"
                onClick={onMigrate}
                disabled={isMigrating}
                aria-busy={isMigrating}
              >
                {isMigrating ? 'Переносим…' : 'Перенести'}
              </button>
              <button
                type="button"
                className="button button--ghost auth-action"
                onClick={onDismiss}
                disabled={isMigrating}
              >
                Не сейчас
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="button button--primary auth-action"
                onClick={onDownload}
              >
                Скачать копию
              </button>
              <button
                type="button"
                className="button button--ghost auth-action"
                onClick={onDismiss}
              >
                Продолжить
              </button>
            </>
          )}
        </div>
      </div>
    </dialog>
  )
}
