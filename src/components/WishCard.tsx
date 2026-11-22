import { getCategoryLabel, type Status, type Wish } from '../types'
import { Trash2, Check, Pencil, Link as LinkIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

type WishCardProps = {
  wish: Wish
  highlighted: boolean
  onSetStatus: (wish: Wish, status: Status) => void
  onRemove: (wish: Wish) => void
  onEdit: (wish: Wish) => void
}

export function WishCard({
  wish,
  highlighted,
  onSetStatus,
  onRemove,
  onEdit,
}: WishCardProps) {
  const isTried = wish.status === 'tried'
  const statusId = `wish-status-${wish.id}`

  const displayUrl = wish.url
    ? (() => {
        try {
          return new URL(wish.url).hostname.replace(/^www\./, '')
        } catch {
          return null
        }
      })()
    : null

  return (
    <li
      className={[
        'wish-card',
        isTried ? 'wish-card--tried' : '',
        highlighted ? 'wish-card--highlighted' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      data-wish-id={wish.id}
    >
      <div className="wish-card__top">
        <Badge
          variant="ghost"
          className={[
            'category-badge h-6 rounded-full border-0 bg-transparent px-[9px] py-0 text-[0.75rem] font-semibold hover:bg-transparent',
            `category-badge--${wish.category}`,
          ].join(' ')}
        >
          {getCategoryLabel(wish.category)}
        </Badge>

        <div className="wish-card__top-actions">
          {isTried ? (
            <span
              id={statusId}
              className="status-label status-label--tried-status inline-flex items-center gap-1 text-[0.75rem] font-semibold text-[var(--success)]"
            >
              <Check className="h-3 w-3" />
              Попробовано
            </span>
          ) : (
            <span id={statusId} className="sr-only">
              Хочу попробовать
            </span>
          )}

          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="icon-button icon-button--edit h-11 w-11 rounded-xl hover:bg-[var(--surface-hover)]"
              aria-label={`Редактировать «${wish.title}»`}
              data-action="edit"
              onClick={() => onEdit(wish)}
            >
              <Pencil className="icon-button__icon h-[18px] w-[18px]" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="icon-button h-11 w-11 rounded-xl hover:bg-danger-soft hover:text-danger"
              aria-label={`Удалить «${wish.title}»`}
              data-action="delete"
              onClick={() => onRemove(wish)}
            >
              <Trash2 className="icon-button__icon h-[18px] w-[18px]" />
            </Button>
          </div>
        </div>
      </div>

      <h2 className="wish-card__title">{wish.title}</h2>

      {displayUrl && wish.url && (
        <a
          href={wish.url}
          target="_blank"
          rel="noopener noreferrer"
          className="wish-card__url mt-1 flex items-center gap-1 text-[0.75rem] text-[var(--muted)] underline decoration-[var(--line)] underline-offset-2 hover:text-[var(--ink)] hover:decoration-[var(--ink)]"
        >
          <LinkIcon className="h-3 w-3" />
          {displayUrl}
        </a>
      )}

      <div className="wish-card__footer">
        <Button
          variant="outline"
          className={[
            'status-action h-auto min-h-11 w-fit max-w-full justify-start gap-[5px] whitespace-normal rounded-[12px] border border-[var(--line-strong)] bg-transparent px-3 py-2 text-left text-[0.875rem] font-semibold text-[var(--ink)] no-underline shadow-none hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]',
            isTried ? 'text-[var(--ink)] hover:text-[var(--ink)]' : '',
          ].join(' ')}
          data-action="status"
          aria-describedby={statusId}
          aria-label={
            isTried
              ? `Вернуть «${wish.title}» в желания`
              : `Отметить «${wish.title}» как попробованное`
          }
          onClick={() => onSetStatus(wish, isTried ? 'want' : 'tried')}
        >
          {isTried ? 'Вернуть в желания' : 'Отметить как попробованное'}
        </Button>
      </div>
    </li>
  )
}
