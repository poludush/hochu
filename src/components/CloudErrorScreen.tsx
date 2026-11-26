import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'

type CloudErrorScreenProps = {
  message: string
  isRetrying: boolean
  onRetry: () => void
  onSignOut: () => void
}

export function CloudErrorScreen({
  message,
  isRetrying,
  onRetry,
  onSignOut,
}: CloudErrorScreenProps) {
  return (
    <section className="storage-error" aria-labelledby="cloud-error-title">
      <div className="storage-error__head">
        <AlertTriangle className="storage-error__icon h-[22px] w-[22px] text-[var(--danger)]" />
        <div>
          <h2 className="storage-error__title" id="cloud-error-title">
            Не удалось загрузить желания
          </h2>
          <p className="storage-error__text">{message}</p>
          <p className="storage-error__text">
            Данные в аккаунте не изменены. Можно повторить загрузку или войти
            заново.
          </p>
        </div>
      </div>

      <div className="storage-error__actions">
        <Button
          variant="outline"
          onClick={onRetry}
          disabled={isRetrying}
          className="button--ghost h-12"
        >
          {isRetrying ? 'Повторяем…' : 'Повторить'}
        </Button>
        <Button
          variant="outline"
          onClick={onSignOut}
          disabled={isRetrying}
          className="button--danger h-12"
        >
          Войти заново
        </Button>
      </div>
    </section>
  )
}
