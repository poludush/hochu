import { AlertTriangle } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import type { ReadErrorReason } from '../data/wishRepository'

type StorageErrorScreenProps = {
  reason: ReadErrorReason
  rawAvailable: boolean
  backupExists: boolean
  isRetrying: boolean
  isResetting: boolean
  confirmOpen: boolean
  recoveryError: string | null
  onRetry: () => void
  onDownload: () => void
  onRequestReset: () => void
  onCancelReset: () => void
  onConfirmReset: () => void
}

export function StorageErrorScreen({
  reason,
  rawAvailable,
  backupExists,
  isRetrying,
  isResetting,
  confirmOpen,
  recoveryError,
  onRetry,
  onDownload,
  onRequestReset,
  onCancelReset,
  onConfirmReset,
}: StorageErrorScreenProps) {
  const reasonText =
    reason === 'unsupported-version'
      ? 'Сохранённые данные имеют несовместимую версию формата.'
      : 'Сохранённые данные повреждены или имеют неожиданный формат.'

  return (
    <section className="storage-error" aria-labelledby="storage-error-title">
      <div className="storage-error__head">
        <AlertTriangle className="storage-error__icon h-[22px] w-[22px] text-[var(--danger)]" />
        <div>
          <h2 className="storage-error__title" id="storage-error-title">
            Не удалось прочитать сохранённые данные
          </h2>
          <p className="storage-error__text">{reasonText}</p>
          <p className="storage-error__text">
            Мы не будем перезаписывать их автоматически. Можно повторить
            чтение, скачать копию или начать новый каталог — исходные данные
            перед этим будут сохранены в резервную копию.
          </p>
        </div>
      </div>

      <div className="storage-error__actions">
        <Button
          variant="outline"
          onClick={onRetry}
          disabled={isRetrying || isResetting}
          className="button--ghost h-12"
        >
          {isRetrying ? 'Повторяем…' : 'Повторить'}
        </Button>
        <Button
          variant="outline"
          onClick={onDownload}
          disabled={!rawAvailable || isResetting}
          className="button--ghost h-12"
        >
          Скачать копию
        </Button>
        <Button
          variant="outline"
          onClick={onRequestReset}
          disabled={isRetrying || isResetting || confirmOpen}
          className="button--danger h-12"
        >
          Начать новый каталог
        </Button>
      </div>

      {confirmOpen && (
        <div className="storage-error__confirm">
          <p className="storage-error__warning">
            {backupExists
              ? 'Резервная копия уже существует. Новая операция перезапишет её.'
              : 'Перед сбросом исходные данные будут сохранены в резервную копию.'}
          </p>
          <p className="storage-error__text">
            После сброса приложение начнёт с пустого каталога. Отменить это
            действие внутри приложения будет нельзя.
          </p>
          <div className="storage-error__actions">
            <Button
              type="button"
              variant="outline"
              onClick={onCancelReset}
              disabled={isResetting}
              className="button--ghost h-12"
            >
              Отмена
            </Button>
            <Button
              type="button"
              className="button--primary h-12"
              onClick={onConfirmReset}
              disabled={isResetting}
            >
              {isResetting
                ? 'Создаём копию…'
                : backupExists
                  ? 'Перезаписать копию и начать заново'
                  : 'Создать копию и начать заново'}
            </Button>
          </div>
        </div>
      )}

      {recoveryError !== null && (
        <Alert variant="destructive" role="alert" className="storage-error__recovery-error">
          <AlertDescription>{recoveryError}</AlertDescription>
        </Alert>
      )}
    </section>
  )
}
