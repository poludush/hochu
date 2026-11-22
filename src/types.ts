export type CategoryId = 'food' | 'movies' | 'books' | 'places' | 'other'

export type Status = 'want' | 'tried'

export type Wish = {
  id: string
  title: string
  category: CategoryId
  status: Status
  createdAt: string
  url?: string
}

export type FilterValue = 'all' | CategoryId

export type Category = {
  id: CategoryId
  label: string
}

export const CATEGORIES: readonly Category[] = [
  { id: 'food', label: 'Еда' },
  { id: 'movies', label: 'Фильмы' },
  { id: 'books', label: 'Книги' },
  { id: 'places', label: 'Места' },
  { id: 'other', label: 'Другое' },
]

export function getCategoryLabel(category: CategoryId): string {
  return CATEGORIES.find((item) => item.id === category)?.label ?? category
}
