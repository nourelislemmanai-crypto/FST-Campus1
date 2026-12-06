import { seedDatabase } from './seed'
import type { DemoCollection, DemoDatabase } from './types'

/**
 * Demo store key. Bumped v1 → v2 for Phase 0 (REMEDIATION-PHASE0.md
 * §5.1): seed fixes do not reach browsers already seeded under v1 —
 * `readDatabase` merges stored collections over the fresh seed, so a
 * changed seed alone leaves the old seeded rows in place. A new key
 * forces a clean re-seed on first load after the bump.
 *
 * Consequence: every browser's existing local demo data (including
 * content the user created in the demo) is discarded and re-seeded
 * from the current seed. That is the intended trade-off for Phase 0:
 * the privacy fixes (ownerless seeded content, dead .invalid
 * contacts, conv-3 removal) must reach already-seeded browsers.
 */
const STORAGE_KEY = 'fst-campus-demo-db-v2'
const LATENCY_MS = 220

type ItemOf<K extends DemoCollection> = DemoDatabase[K][number]

function clone<T>(value: T): T {
  return structuredClone(value)
}

function delay(): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, LATENCY_MS)
  })
}

function readDatabase(): DemoDatabase {
  const defaults = clone(seedDatabase)

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return defaults
    }

    const parsed = JSON.parse(raw) as Partial<DemoDatabase>
    return { ...defaults, ...parsed }
  } catch {
    return defaults
  }
}

function writeDatabase(database: DemoDatabase): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(database))
}

type CollectionListener = () => void
const collectionListeners = new Map<DemoCollection, Set<CollectionListener>>()

/**
 * Subscribe to writes on one collection. Every mutation goes through
 * the store functions below, so all `useDemoCollection` instances for
 * that collection are notified — no instance keeps stale data after
 * another instance (or another section of the same page) writes.
 */
export function subscribeCollection(
  collection: DemoCollection,
  listener: CollectionListener,
): () => void {
  let listeners = collectionListeners.get(collection)
  if (!listeners) {
    listeners = new Set()
    collectionListeners.set(collection, listeners)
  }
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function notifyCollection(collection: DemoCollection): void {
  collectionListeners.get(collection)?.forEach((listener) => listener())
}

function notifyAllCollections(): void {
  collectionListeners.forEach((listeners) => {
    listeners.forEach((listener) => listener())
  })
}

export async function listCollection<K extends DemoCollection>(
  collection: K,
): Promise<DemoDatabase[K]> {
  await delay()
  return clone(readDatabase()[collection])
}

export async function createRecord<K extends DemoCollection>(
  collection: K,
  item: ItemOf<K>,
): Promise<DemoDatabase[K]> {
  await delay()
  const database = readDatabase()
  const records = database[collection] as unknown as ItemOf<K>[]
  records.unshift(item)
  writeDatabase(database)
  notifyCollection(collection)
  return clone(database[collection])
}

export async function updateRecord<K extends DemoCollection>(
  collection: K,
  id: string,
  patch: Partial<ItemOf<K>>,
): Promise<DemoDatabase[K]> {
  await delay()
  const database = readDatabase()
  const records = database[collection] as unknown as ItemOf<K>[]
  const next = records.map((record) =>
    (record as { id: string }).id === id
      ? ({ ...record, ...patch } as ItemOf<K>)
      : record,
  )
  database[collection] = next as unknown as DemoDatabase[K]
  writeDatabase(database)
  notifyCollection(collection)
  return clone(database[collection])
}

export async function deleteRecord<K extends DemoCollection>(
  collection: K,
  id: string,
): Promise<DemoDatabase[K]> {
  await delay()
  const database = readDatabase()
  const records = database[collection] as unknown as ItemOf<K>[]
  database[collection] = records.filter(
    (record) => (record as { id: string }).id !== id,
  ) as unknown as DemoDatabase[K]
  writeDatabase(database)
  notifyCollection(collection)
  return clone(database[collection])
}

export async function replaceCollection<K extends DemoCollection>(
  collection: K,
  items: DemoDatabase[K],
): Promise<DemoDatabase[K]> {
  await delay()
  const database = readDatabase()
  database[collection] = items
  writeDatabase(database)
  notifyCollection(collection)
  return clone(database[collection])
}

export async function resetDemoData(): Promise<void> {
  await delay()
  window.localStorage.removeItem(STORAGE_KEY)
  notifyAllCollections()
}

export function hasLocalDemoChanges(): boolean {
  try {
    return Boolean(window.localStorage.getItem(STORAGE_KEY))
  } catch {
    return false
  }
}
