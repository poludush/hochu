import { AlertTriangle } from 'lucide-react'

export function ConfigErrorScreen() {
  return (
    <div className="app">
      <div className="app__inner">
        <header className="app-header">
          <h1 className="app-header__title">Хочу попробовать</h1>
        </header>

        <section
          className="storage-error"
          aria-labelledby="config-error-title"
        >
          <div className="storage-error__head">
            <AlertTriangle className="storage-error__icon h-[22px] w-[22px] text-[var(--danger)]" />
            <div>
              <h2 className="storage-error__title" id="config-error-title">
                Не настроено подключение к Supabase
              </h2>
              <p className="storage-error__text">
                В окружении нет <code>VITE_SUPABASE_URL</code> и{' '}
                <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>.
              </p>
              <p className="storage-error__text">
                Создайте <code>.env.local</code> по образцу{' '}
                <code>.env.example</code>, подставьте Project URL и
                publishable key из Supabase Dashboard → Project Settings → API
                и перезапустите dev-сервер или сборку.
              </p>
              <p className="storage-error__text">
                Без этих значений приложение не переключается в локальный
                режим: иначе данные разошлись бы между устройством и сервером.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
