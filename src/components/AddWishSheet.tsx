import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
  type SyntheticEvent,
} from 'react'
import { CATEGORIES, type CategoryId } from '../types'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Link as LinkIcon, X } from 'lucide-react'

type WishEditPatch = {
  title: string
  category: CategoryId
  url: string | null
}

type AddWishSheetProps = {
  onAdd: (title: string, category: CategoryId, url?: string) => Promise<void>
  onClose: () => void
  isOpen: boolean
  editMode?: boolean
  initialData?: { title: string; category: CategoryId; url?: string }
  onEdit?: (id: string, patch: WishEditPatch) => Promise<void>
  editId?: string
}

export function AddWishSheet({
  onAdd,
  onClose,
  isOpen,
  editMode = false,
  initialData,
  onEdit,
  editId,
}: AddWishSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const urlInputRef = useRef<HTMLInputElement>(null)

  const [title, setTitle] = useState(initialData?.title ?? '')
  const [category, setCategory] = useState<CategoryId | null>(initialData?.category ?? null)
  const [url, setUrl] = useState(initialData?.url ?? '')
  const [urlError, setUrlError] = useState<string | null>(null)
  const [titleTouched, setTitleTouched] = useState(false)
  /** Попытка отправить форму: только она делает подсказку категории ошибкой. */
  const [categoryAttempted, setCategoryAttempted] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  useEffect(() => {
    // Сброс состояния валидации при открытии формы
    setTitleTouched(false)
    setCategoryAttempted(false)
    setSubmitError(null)
  }, [isOpen])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      inputRef.current?.focus()
    }, 50)

    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!isOpen) {
      return
    }

    const dialog = dialogRef.current

    if (!dialog) {
      return
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    if (!dialog.open) {
      dialog.showModal()
    }

    return () => {
      document.body.style.overflow = previousOverflow

      if (dialog.open) {
        dialog.close()
      }
    }
  }, [isOpen])

  const trimmedTitle = title.trim()
  const isTitleMissing = trimmedTitle.length === 0
  const showTitleError = titleTouched && isTitleMissing
  const showCategoryError = categoryAttempted && category === null
  /** После ухода из заполненного названия — тихая подсказка, а не ошибка. */
  const showCategoryHint =
    !showCategoryError && category === null && titleTouched && !isTitleMissing
  const showInputError = showTitleError
  const canSubmit = !isTitleMissing && category !== null && !isSubmitting

  function validateUrl(value: string): string | null {
    if (value.trim().length === 0) return null
    if (!/^https?:\/\//i.test(value.trim())) {
      return 'Ссылка должна начинаться с http:// или https://'
    }
    return null
  }

  function focusUrlInput() {
    const input = urlInputRef.current

    if (input === null) return

    input.focus({ preventScroll: true })
    input.scrollIntoView({
      block: 'nearest',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
    })
  }

  let hintText = ''
  let hintIsError = false

  if (submitError !== null) {
    hintText = submitError
    hintIsError = true
  } else if (showTitleError) {
    hintText = 'Введите название'
    hintIsError = true
  } else if (showCategoryError) {
    hintText = 'Выберите категорию'
    hintIsError = true
  } else if (showCategoryHint) {
    hintText = 'Выберите категорию'
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (isTitleMissing) {
      setTitleTouched(true)
    }

    if (category === null) {
      setCategoryAttempted(true)
    }

    if (!canSubmit || category === null) {
      return
    }

    const urlTrimmed = url.trim()
    const urlValidation = validateUrl(urlTrimmed)
    if (urlValidation) {
      setUrlError(urlValidation)
      focusUrlInput()
      return
    }

    setSubmitError(null)
    setIsSubmitting(true)

    try {
      if (editMode && onEdit && editId) {
        await onEdit(editId, {
          title: trimmedTitle,
          category,
          url: urlTrimmed.length > 0 ? urlTrimmed : null,
        })
      } else {
        await onAdd(trimmedTitle, category, urlTrimmed || undefined)
      }
    } catch (error) {
      console.error('[hochu] Не удалось сохранить желание.', error)
      setSubmitError(
        'Не удалось сохранить. Проверьте доступ к хранилищу и попробуйте ещё раз.',
      )
      setIsSubmitting(false)
    }
  }

  function handleDialogCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault()
    onClose()
  }

  function handleDialogClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) {
      onClose()
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="sheet"
      aria-labelledby="add-wish-title"
      onCancel={handleDialogCancel}
      onClick={handleDialogClick}
    >
      <form className="sheet__panel" onSubmit={handleSubmit} noValidate>
        <h2
          id="add-wish-title"
          className="form-title text-[1.375rem] font-bold text-[var(--ink)]"
        >
          {editMode ? 'Редактировать желание' : 'Добавить желание'}
        </h2>

        <div className="form-field">
          <Label htmlFor="wish-title" className="form-label">
            Название желания
          </Label>
          <Input
            ref={inputRef}
            id="wish-title"
            className={[
              'form-input h-[52px] w-full rounded-[12px] border-0 bg-[var(--surface-muted)] px-4 text-[16px] focus:shadow-[0_0_0_2px_var(--ink)]',
              showInputError ? 'shadow-[0_0_0_2px_var(--danger)]' : '',
            ].join(' ')}
            type="text"
            value={title}
            onChange={(event) => {
              const value = event.target.value
              setTitle(value)
              setSubmitError(null)
              if (value.trim().length === 0) {
                setTitleTouched(true)
              }
            }}
            onBlur={() => setTitleTouched(true)}
            maxLength={120}
            placeholder="Например, пад тай"
            autoComplete="off"
            enterKeyHint="done"
            autoFocus
            aria-invalid={showInputError}
            aria-describedby="add-wish-hint"
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return

              e.preventDefault()
              setTitleTouched(true)

              if (trimmedTitle.length === 0) {
                return
              }

              dialogRef.current?.querySelector('form')?.requestSubmit()
            }}
          />
          <p
            id="add-wish-hint"
            className={[
              'form-hint text-[0.875rem]',
              hintIsError ? '!text-[var(--danger)]' : 'text-[var(--muted)]',
            ].join(' ')}
            aria-live="polite"
          >
            {hintText}
          </p>
        </div>

        <fieldset className="category-fieldset">
          <legend className="form-label">Категория</legend>
          <div className="category-picker flex flex-wrap gap-2">
            {CATEGORIES.map((option) => (
              <button
                key={option.id}
                type="button"
                className={[
                  'category-option flex h-11 min-h-11 items-center justify-center rounded-full bg-[var(--surface-muted)] px-4 text-[0.875rem] font-medium text-[var(--ink)] transition-colors duration-160 hover:bg-[var(--surface-hover)]',
                  category === option.id
                    ? 'bg-[var(--ink)] text-[var(--on-dark)] hover:bg-[#2B2B2B]'
                    : '',
                ].join(' ')}
                onClick={() => {
                  setCategory(category === option.id ? null : option.id)
                  setCategoryAttempted(false)
                  setSubmitError(null)
                }}
                aria-pressed={category === option.id}
              >
                {option.label}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="form-field">
          <Label htmlFor="url-input" className="form-label">Ссылка</Label>
          <div className="relative">
            <input
              ref={urlInputRef}
              type="text"
              id="url-input"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value)
                if (urlError !== null) {
                  setUrlError(null)
                }
              }}
              onBlur={() => setUrlError(validateUrl(url))}
              placeholder="https://..."
              maxLength={200}
              className={[
                'form-input h-[52px] w-full rounded-[12px] border-0 bg-[var(--surface-muted)] pl-10 pr-10 text-[16px] focus:shadow-[0_0_0_2px_var(--ink)]',
                urlError ? 'shadow-[0_0_0_2px_var(--danger)]' : '',
              ].join(' ')}
              aria-invalid={urlError !== null}
              aria-describedby={urlError !== null ? 'url-error' : undefined}
            />
            <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--muted)]" />
            {url && (
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-full text-[var(--muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                onClick={() => {
                  setUrl('')
                  setUrlError(null)
                  focusUrlInput()
                }}
                aria-label="Очистить ссылку"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
          {urlError && (
            <p
              id="url-error"
              className="form-hint text-[0.875rem] !text-[var(--danger)]"
              aria-live="polite"
            >
              {urlError}
            </p>
          )}
        </div>

        <div className="sheet__actions flex gap-2">
          <Button
            type="button"
            className="button--ghost flex-0"
            onClick={onClose}
          >
            Отмена
          </Button>
          <Button
            type="submit"
            className="button--primary"
            disabled={!canSubmit}
            aria-busy={isSubmitting}
          >
            {editMode ? 'Сохранить' : 'Добавить'}
          </Button>
        </div>
      </form>
    </dialog>
  )
}
