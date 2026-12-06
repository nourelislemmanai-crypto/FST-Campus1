import { useCallback, useEffect, useState } from 'react'
import {
  createRecord,
  deleteRecord,
  listCollection,
  subscribeCollection,
  updateRecord,
} from './store'
import type { DemoCollection, DemoDatabase } from './types'

type ItemOf<K extends DemoCollection> = DemoDatabase[K][number]

export interface DemoCollectionState<K extends DemoCollection> {
  items: Array<ItemOf<K>>
  loading: boolean
  error: boolean
  reload: () => void
  create: (item: ItemOf<K>) => Promise<void>
  update: (id: string, patch: Partial<ItemOf<K>>) => Promise<void>
  remove: (id: string) => Promise<void>
}

export function useDemoCollection<K extends DemoCollection>(
  collection: K,
): DemoCollectionState<K> {
  const [items, setItems] = useState<Array<ItemOf<K>>>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    const run = async () => {
      try {
        const next = await listCollection(collection)
        if (!cancelled) {
          setItems(next)
          setError(false)
        }
      } catch {
        if (!cancelled) {
          setError(true)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void run()

    return () => {
      cancelled = true
    }
  }, [collection, reloadKey])

  // Cross-instance sync: when any hook (this one or another section
  // of the same page) writes this collection, re-list so the displayed
  // data stays current without a page reload. Loading is left untouched
  // so other sections do not flash a loading state.
  useEffect(() => {
    return subscribeCollection(collection, () => {
      setReloadKey((key) => key + 1)
    })
  }, [collection])

  const reload = useCallback(() => {
    setLoading(true)
    setError(false)
    setReloadKey((key) => key + 1)
  }, [])

  const create = useCallback(
    async (item: ItemOf<K>) => {
      const next = await createRecord(collection, item)
      setItems(next)
    },
    [collection],
  )

  const update = useCallback(
    async (id: string, patch: Partial<ItemOf<K>>) => {
      const next = await updateRecord(collection, id, patch)
      setItems(next)
    },
    [collection],
  )

  const remove = useCallback(
    async (id: string) => {
      const next = await deleteRecord(collection, id)
      setItems(next)
    },
    [collection],
  )

  return {
    items,
    loading,
    error,
    reload,
    create,
    update,
    remove,
  }
}
