import { CATEGORIES, type FilterValue } from '../types'

type FilterChipsProps = {
  value: FilterValue
  counts: Record<FilterValue, number>
  onChange: (value: FilterValue) => void
}

const OPTIONS: ReadonlyArray<{ id: FilterValue; label: string }> = [
  { id: 'all', label: 'Все' },
  ...CATEGORIES,
]

export function FilterChips({ value, counts, onChange }: FilterChipsProps) {
  return (
    <nav className="chips" aria-label="Фильтр по категориям">
      <div className="chip-list flex gap-2 overflow-x-auto scrollbar-none">
        {OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            className={[
              'chip flex-0 h-11 min-w-0 whitespace-nowrap rounded-full border-0 bg-[var(--surface-muted)] px-4 text-[0.9375rem] font-semibold text-[var(--ink)] transition-colors duration-160 hover:bg-[var(--surface-hover)]',
              value === option.id
                ? 'chip--pressed bg-[var(--ink)] text-[var(--on-dark)]'
                : '',
            ].join(' ')}
            onClick={() => onChange(option.id as FilterValue)}
            aria-pressed={value === option.id}
          >
            <span>{option.label}</span>
            <span className="chip__dot" aria-hidden="true">
              ·
            </span>
            <span className="chip__count" aria-hidden="true">
              {counts[option.id]}
            </span>
          </button>
        ))}
      </div>
    </nav>
  )
}
