import { useEffect, useMemo, useRef, useState } from 'react'
import { AddWishSheet } from './components/AddWishSheet'
import { FilterChips } from './components/FilterChips'
import { Plus, AlertTriangle } from 'lucide-react'
import { StorageErrorScreen } from './components/StorageErrorScreen'
import { WishCard } from './components/WishCard'
import { AuthHeader as AuthHeaderView } from './components/auth/AuthHeader'
import { AUTH_ENABLED } from './auth/flag'
import { openCatalog } from './data/catalog'
import {
  StorageBackupError,
  StorageResetError,
  type CatalogLoad,
  type ReadError,
  type StorageKind,
  type WishRepository,
} from './data/wishRepository'
import {
  getCategoryLabel,
  type CategoryId,
  type FilterValue,
  type Status,
  type Wish,
} from './types'

const SKELETON_ROWS = [1, 2, 3]
const HIGHLIGHT_MS = 1500
const UNDO_MS = 5000

/**
 * Демо-вход подключается только в dev. В production-сборке `AUTH_ENABLED`
 * равно `false`, ветка становится мёртвой и модуль выпадает из бандла.
 */
const AuthHeader = AUTH_ENABLED ? AuthHeaderView : null

function sortWishes(items: Wish[]): Wish[] {
  return [...items].sort((a, b) => {
    if (a.status !== b.status) return a.status === 'want' ? -1 : 1
    return b.createdAt.localeCompare(a.createdAt)
  })
}

type SheetTrigger = 'fab' | 'empty'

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

function App() {
  const [repository, setRepository] = useState<WishRepository | null>(null)
  const [items, setItems] = useState<Wish[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [readError, setReadError] = useState<ReadError | null>(null)
  const [storageKind, setStorageKind] = useState<StorageKind>('local')
  const [filter, setFilter] = useState<FilterValue>('all')

  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [sheetTrigger, setSheetTrigger] = useState<SheetTrigger>('fab')

  const [highlightedId, setHighlightedId] = useState<string | null>(null)

  const [actionError, setActionError] = useState<string | null>(null)
  const [undoWish, setUndoWish] = useState<Wish | null>(null)

  const [editingWish, setEditingWish] = useState<Wish | null>(null)

  const [isRetrying, setIsRetrying] = useState(false)
  const [isResetting, setIsResetting] = useState(false)
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false)
  const [backupExists, setBackupExists] = useState(false)
  const [recoveryError, setRecoveryError] = useState<string | null>(null)

  const fabRef = useRef<HTMLButtonElement>(null)
  const emptyAddRef = useRef<HTMLButtonElement>(null)
  const undoTimerRef = useRef<number | null>(null)
  const liveRegionRef = useRef<HTMLDivElement>(null)
  const pendingFocusRef = useRef<{
    wishId: string
    announcement: string | null
  } | null>(null)
  const deleteFocusRef = useRef<{ wishId: string | null } | null>(null)
  const focusTriggerAfterCloseRef = useRef(false)
  const focusEmptyAfterResetRef = useRef(false)

  useEffect(() => {
    let cancelled = false

    void openCatalog()
      .then(({ repository: nextRepository, load }) => {
        if (cancelled) {
          return
        }

        setRepository(nextRepository)
        applyLoad(load)
        setRecoveryError(null)
      })
      .catch((error: unknown) => {
        console.error('[hochu] Не удалось открыть каталог.', error)

        if (!cancelled) {
          setIsLoading(false)
          setReadError({
            status: 'read-error',
            reason: 'corrupt',
            raw: null,
          })
          setRecoveryError(
            'Не удалось открыть каталог. Перезагрузите страницу и попробуйте ещё раз.',
          )
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (isLoading) {
      return
    }

    const pending = pendingFocusRef.current

    if (pending !== null) {
      const card = document.querySelector<HTMLElement>(
        `[data-wish-id="${pending.wishId}"]`,
      )
      const action = card?.querySelector<HTMLButtonElement>(
        '[data-action="status"]',
      )
      const reduceMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches

      card?.scrollIntoView({
        block: 'nearest',
        behavior: reduceMotion ? 'auto' : 'smooth',
      })

      if (action) {
        action.focus({ preventScroll: true })

        if (pending.announcement !== null) {
          announce(pending.announcement)
        }
      } else {
        console.warn('[hochu] Не найдена кнопка действия новой карточки.')
        announce(pending.announcement ?? 'Желание добавлено.')
      }

      pendingFocusRef.current = null
      return
    }

    const deleteTarget = deleteFocusRef.current

    if (deleteTarget !== null) {
      let target: HTMLButtonElement | null = null

      if (deleteTarget.wishId !== null) {
        target = document.querySelector<HTMLButtonElement>(
          `[data-wish-id="${deleteTarget.wishId}"] [data-action="status"]`,
        )
      }

      if (target === null) {
        target = emptyAddRef.current ?? fabRef.current
      }

      target?.focus({ preventScroll: true })
      deleteFocusRef.current = null
    }
  }, [items, filter, isLoading])

  useEffect(() => {
    if (highlightedId === null) {
      return
    }

    const timer = window.setTimeout(() => {
      setHighlightedId(null)
    }, HIGHLIGHT_MS)

    return () => {
      window.clearTimeout(timer)
    }
  }, [highlightedId])

  useEffect(() => {
    if (isSheetOpen || !focusTriggerAfterCloseRef.current) {
      return
    }

    const target =
      sheetTrigger === 'empty' ? emptyAddRef.current : fabRef.current

    target?.focus({ preventScroll: true })
    focusTriggerAfterCloseRef.current = false
  }, [isSheetOpen, sheetTrigger])

  useEffect(() => {
    if (
      !focusEmptyAfterResetRef.current ||
      isLoading ||
      readError !== null ||
      items.length > 0
    ) {
      return
    }

    emptyAddRef.current?.focus({ preventScroll: true })
    focusEmptyAfterResetRef.current = false
  }, [isLoading, readError, items.length])

  useEffect(() => {
    return () => {
      if (undoTimerRef.current !== null) {
        window.clearTimeout(undoTimerRef.current)
      }
    }
  }, [])

  function announce(message: string) {
    if (liveRegionRef.current !== null) {
      liveRegionRef.current.textContent = message
    }
  }

  function applyLoad(load: CatalogLoad) {
    if (load.status === 'ready') {
      setItems(sortWishes(load.items))
      setStorageKind(load.storage)
      setReadError(null)
      setResetConfirmOpen(false)
      setIsResetting(false)
    } else {
      setItems([])
      setStorageKind('local')
      setReadError(load)
      setResetConfirmOpen(false)
    }

    setIsLoading(false)
  }

  function clearUndoTimer() {
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current)
      undoTimerRef.current = null
    }
  }

  function openSheet(trigger: SheetTrigger) {
    setSheetTrigger(trigger)
    focusTriggerAfterCloseRef.current = false
    setEditingWish(null)
    setIsSheetOpen(true)
  }

  async function handleAdd(title: string, category: CategoryId, url?: string) {
    if (repository === null || readError !== null) {
      throw new Error('Каталог недоступен для записи.')
    }

    const wish = await repository.add({ title, category, url })
    const isSessionOnly = storageKind === 'unavailable'
    const categoryLabel = getCategoryLabel(wish.category)

    pendingFocusRef.current = {
      wishId: wish.id,
      announcement: isSessionOnly
        ? `Добавлено в текущую сессию: ${wish.title}, ${categoryLabel}`
        : `Добавлено: ${wish.title}, ${categoryLabel}`,
    }
    focusTriggerAfterCloseRef.current = false
    setItems((current) => [wish, ...current])
    setFilter('all')
    setActionError(null)
    setHighlightedId(wish.id)
    setIsSheetOpen(false)
  }

  async function handleSetStatus(wish: Wish, status: Status) {
    if (repository === null || readError !== null) {
      return
    }

    try {
      await repository.setStatus(wish.id, status)
      setItems((current) =>
        current.map((item) =>
          item.id === wish.id ? { ...item, status } : item,
        ),
      )
      setActionError(null)
    } catch (error) {
      console.warn('[hochu] Не удалось изменить статус.', error)
      setActionError('Не удалось сохранить статус. Попробуйте ещё раз.')
    }
  }

  async function handleDelete(wish: Wish) {
    if (repository === null || readError !== null) {
      return
    }

    try {
      await repository.remove(wish.id)
    } catch (error) {
      console.warn('[hochu] Не удалось удалить желание.', error)
      setActionError('Не удалось удалить желание. Изменения не сохранены.')
      return
    }

    const remaining = items.filter((item) => item.id !== wish.id)
    const visibleBefore =
      filter === 'all'
        ? items
        : items.filter((item) => item.category === filter)
    const visibleIndex = visibleBefore.findIndex((item) => item.id === wish.id)
    const filterWillBeEmpty =
      filter !== 'all' &&
      !remaining.some((item) => item.category === filter)
    const nextFilter =
      filterWillBeEmpty || remaining.length === 0 ? 'all' : filter
    const visibleRemaining =
      nextFilter === 'all'
        ? remaining
        : remaining.filter((item) => item.category === nextFilter)
    const nextFocus =
      nextFilter === filter
        ? visibleRemaining[visibleIndex] ??
          visibleRemaining[visibleIndex - 1] ??
          visibleRemaining[0] ??
          null
        : (visibleRemaining[0] ?? null)

    setItems(remaining)
    setActionError(null)
    setHighlightedId(null)

    if (filterWillBeEmpty || remaining.length === 0) {
      setFilter('all')
    }

    deleteFocusRef.current = { wishId: nextFocus?.id ?? null }

    clearUndoTimer()
    setUndoWish(wish)
    undoTimerRef.current = window.setTimeout(() => {
      setUndoWish(null)
      undoTimerRef.current = null
    }, UNDO_MS)
  }

  async function handleUndo() {
    const wish = undoWish

    if (wish === null || repository === null) {
      return
    }

    clearUndoTimer()
    setUndoWish(null)

    try {
      await repository.restore(wish)
      pendingFocusRef.current = {
        wishId: wish.id,
        announcement: `Восстановлено: ${wish.title}`,
      }
      setItems((current) => [wish, ...current])
      setActionError(null)
    } catch (error) {
      console.warn('[hochu] Не удалось восстановить желание.', error)
      setActionError(
        'Не удалось восстановить желание. Изменения не сохранены.',
      )
    }
  }

  function handleEdit(wish: Wish) {
    setEditingWish(wish)
    setSheetTrigger('fab')
    focusTriggerAfterCloseRef.current = false
    setIsSheetOpen(true)
  }

  async function handleSave(
    id: string,
    patch: { title: string; category: CategoryId; url: string | null },
  ) {
    if (repository === null || readError !== null || !editingWish) {
      throw new Error('Каталог недоступен для записи.')
    }

    try {
      await repository.update(id, patch)
      const title = patch.title.trim().slice(0, 120)

      setItems((current) =>
        current.map((item) => {
          if (item.id !== id) return item

          const updated: Wish = { ...item, title, category: patch.category }

          if (patch.url === null) {
            delete updated.url
          } else {
            updated.url = patch.url
          }

          return updated
        }),
      )
      setEditingWish(null)
      setIsSheetOpen(false)
      setActionError(null)
      focusTriggerAfterCloseRef.current = true
    } catch (error) {
      console.warn('[hochu] Не удалось сохранить желание.', error)
      throw error
    }
  }

  function handleClose() {
    setEditingWish(null)
    setIsSheetOpen(false)
    focusTriggerAfterCloseRef.current = true
  }

  async function handleRetry() {
    if (repository === null) {
      return
    }

    setIsRetrying(true)
    setRecoveryError(null)

    try {
      const load = await repository.retry()
      applyLoad(load)

      if (load.status === 'read-error') {
        setRecoveryError(
          'Данные всё ещё не читаются. Проверьте хранилище и попробуйте снова.',
        )
      }
    } catch (error) {
      console.error('[hochu] Не удалось повторить чтение.', error)
      setRecoveryError('Не удалось повторить чтение. Попробуйте ещё раз.')
    } finally {
      setIsRetrying(false)
    }
  }

  function handleDownload() {
    const raw = readError?.raw ?? repository?.getRawData() ?? null

    if (raw === null) {
      setRecoveryError('Копия недоступна: исходных данных нет.')
      return
    }

    const blob = new Blob([raw], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    const stamp = new Date()
      .toISOString()
      .slice(0, 19)
      .replaceAll('T', '-')
      .replaceAll(':', '-')

    link.href = url
    link.download = `hochu-wishes-backup-${stamp}.txt`
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  function handleResetRequest() {
    if (repository === null) {
      return
    }

    setRecoveryError(null)
    setBackupExists(repository.hasBackup())
    setResetConfirmOpen(true)
  }

  function handleCancelReset() {
    setResetConfirmOpen(false)
    setRecoveryError(null)
  }

  async function handleConfirmReset() {
    if (repository === null) {
      return
    }

    setIsResetting(true)
    setRecoveryError(null)

    try {
      await repository.resetToEmpty()
      setItems([])
      setStorageKind('local')
      setReadError(null)
      setResetConfirmOpen(false)
      setBackupExists(false)
      focusEmptyAfterResetRef.current = true
      announce('Новый каталог создан.')
    } catch (error) {
      console.warn('[hochu] Не удалось начать новый каталог.', error)

      if (error instanceof StorageBackupError) {
        setRecoveryError(
          'Не удалось создать резервную копию. Сброс не выполнен, исходные данные не изменены.',
        )
      } else if (error instanceof StorageResetError) {
        setRecoveryError(
          'Резервная копия создана, но пустой каталог сохранить не удалось. Исходные данные и копия не изменены.',
        )
      } else {
        setRecoveryError(
          'Не удалось начать новый каталог. Исходные данные не изменены.',
        )
      }
    } finally {
      setIsResetting(false)
    }
  }

  const counts = useMemo<Record<FilterValue, number>>(() => {
    const next: Record<FilterValue, number> = {
      all: items.length,
      food: 0,
      movies: 0,
      books: 0,
      places: 0,
      other: 0,
    }

    for (const wish of items) {
      next[wish.category] += 1
    }

    return next
  }, [items])

  const visibleWishes =
    filter === 'all' ? items : items.filter((wish) => wish.category === filter)
  const filteredCategory = filter === 'all' ? null : filter
  const isCatalogEmpty =
    !isLoading && readError === null && items.length === 0
  const isFilterEmpty =
    !isLoading &&
    readError === null &&
    items.length > 0 &&
    filteredCategory !== null &&
    visibleWishes.length === 0
  const hasCatalog = !isLoading && readError === null && items.length > 0

  const sheetInitialData = useMemo(
    () =>
      editingWish
        ? { title: editingWish.title, category: editingWish.category, url: editingWish.url }
        : undefined,
    [editingWish],
  )

  return (
    <div className="app">
      <div className="app__inner">
        <header className="app-header">
          <h1 className="app-header__title">Хочу попробовать</h1>
          <div className="app-header__meta">
            <p className="app-header__count">
              <span className="app-header__count-value">{items.length}</span>{' '}
              {desiresWord(items.length)}
            </p>
            {AuthHeader !== null && <AuthHeader count={items.length} />}
          </div>
        </header>

        {storageKind === 'unavailable' && readError === null && (
          <div className="system-notice" role="status">
            <AlertTriangle className="system-notice__icon h-[20px] w-[20px]" />
            <span>
              Хранилище недоступно. Изменения не сохранятся после перезагрузки.
            </span>
          </div>
        )}

        {actionError !== null && (
          <div className="system-notice system-notice--error" role="alert">
            <AlertTriangle className="system-notice__icon h-[20px] w-[20px]" />
            <span>{actionError}</span>
          </div>
        )}

        {hasCatalog && (
          <FilterChips value={filter} counts={counts} onChange={setFilter} />
        )}

        <main className="catalog" aria-busy={isLoading}>
          {isLoading ? (
            <div className="skeleton-list" aria-hidden="true">
              {SKELETON_ROWS.map((row) => (
                <div key={row} className="skeleton-card" />
              ))}
            </div>
          ) : readError !== null ? (
            <StorageErrorScreen
              reason={readError.reason}
              rawAvailable={readError.raw !== null}
              backupExists={backupExists}
              isRetrying={isRetrying}
              isResetting={isResetting}
              confirmOpen={resetConfirmOpen}
              recoveryError={recoveryError}
              onRetry={handleRetry}
              onDownload={handleDownload}
              onRequestReset={handleResetRequest}
              onCancelReset={handleCancelReset}
              onConfirmReset={handleConfirmReset}
            />
          ) : isCatalogEmpty ? (
            <div className="empty-state">
              <h2 className="empty-state__title">Пока пусто</h2>
              <p className="empty-state__text">Добавьте первое желание</p>
              <button
                ref={emptyAddRef}
                type="button"
                className="button button--primary"
                onClick={() => openSheet('empty')}
              >
                Добавить желание
              </button>
            </div>
          ) : isFilterEmpty && filteredCategory !== null ? (
            <div className="empty-state empty-state--compact">
              <p className="empty-state__text">
                В категории «{getCategoryLabel(filteredCategory)}» пока ничего
                нет
              </p>
            </div>
          ) : (
            <ul className="wish-list">
              {visibleWishes.map((wish) => (
                <WishCard
                  key={wish.id}
                  wish={wish}
                  highlighted={highlightedId === wish.id}
                  onSetStatus={handleSetStatus}
                  onRemove={handleDelete}
                  onEdit={handleEdit}
                />
              ))}
            </ul>
          )}
        </main>
      </div>

      <div
        ref={liveRegionRef}
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      />

      {undoWish !== null && (
        <div
          className={`undo-toast${hasCatalog ? ' undo-toast--above-fab' : ''}`}
          role="status"
          aria-live="polite"
        >
          <span>Удалено</span>{' '}
          <button
            type="button"
            className="undo-toast__button rounded-full"
            onClick={handleUndo}
          >
            Отменить
          </button>
        </div>
      )}

      {hasCatalog && (
        <button
          ref={fabRef}
          type="button"
          className="fab"
          aria-label="Добавить желание"
          onClick={() => openSheet('fab')}
        >
          <Plus className="fab__icon h-[24px] w-[24px]" />
        </button>
      )}

      {isSheetOpen && readError === null && (
        <AddWishSheet
          onAdd={handleAdd}
          onClose={handleClose}
          isOpen={isSheetOpen}
          editMode={editingWish !== null}
          initialData={sheetInitialData}
          onEdit={handleSave}
          editId={editingWish?.id}
        />
      )}
    </div>
  )
}

export default App
