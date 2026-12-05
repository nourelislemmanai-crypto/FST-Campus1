import { useCallback } from 'react'
import { createId } from './utils'
import { useDemoCollection } from './useDemoCollection'
import type { FavouriteItemType } from './types'

function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

export function useFavourites() {
  const collection = useDemoCollection('favourites')

  const isFavourite = useCallback(
    (itemType: FavouriteItemType, itemId: string): boolean =>
      collection.items.some(
        (item) => item.itemType === itemType && item.itemId === itemId,
      ),
    [collection.items],
  )

  const toggle = useCallback(
    async (itemType: FavouriteItemType, itemId: string): Promise<void> => {
      const existing = collection.items.find(
        (item) => item.itemType === itemType && item.itemId === itemId,
      )
      if (existing) {
        await collection.remove(existing.id)
      } else {
        await collection.create({
          id: createId('fav'),
          itemType,
          itemId,
          createdAt: todayIso(),
        })
      }
    },
    [collection],
  )

  const removeByItem = useCallback(
    async (itemType: FavouriteItemType, itemId: string): Promise<void> => {
      const existing = collection.items.find(
        (item) => item.itemType === itemType && item.itemId === itemId,
      )
      if (existing) {
        await collection.remove(existing.id)
      }
    },
    [collection],
  )

  return {
    items: collection.items,
    loading: collection.loading,
    error: collection.error,
    reload: collection.reload,
    isFavourite,
    toggle,
    removeByItem,
  }
}
