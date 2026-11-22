import {
  createLocalWishRepository,
  type CatalogLoad,
  type WishRepository,
} from './wishRepository'

export type OpenedCatalog = {
  repository: WishRepository
  load: CatalogLoad
}

export async function openCatalog(): Promise<OpenedCatalog> {
  const repository = createLocalWishRepository()

  try {
    return { repository, load: await repository.load() }
  } catch (error) {
    console.error('[hochu] Не удалось открыть каталог.', error)

    return {
      repository,
      load: {
        status: 'read-error',
        reason: 'corrupt',
        raw: null,
      },
    }
  }
}
