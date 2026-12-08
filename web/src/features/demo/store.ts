import { normalizeMessagingDatabase } from './messaging'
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
      return normalizeMessagingDatabase(defaults)
    }

    const parsed = JSON.parse(raw) as Partial<DemoDatabase>
    const merged: DemoDatabase = { ...defaults, ...parsed }
    // Lot 4 migration: a pre-Lot 4 stored database has no
    // `conversationParticipants` / `messageReads`. They must be
    // DERIVED from the stored conversations/messages, never filled
    // from the fresh seed (which would resurrect seeded rows for
    // conversations the stored database no longer has).
    if (!('conversationParticipants' in parsed)) {
      merged.conversationParticipants = []
    }
    if (!('messageReads' in parsed)) {
      merged.messageReads = []
    }
    return normalizeMessagingDatabase(merged)
  } catch {
    return normalizeMessagingDatabase(defaults)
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

// Lot 4 (L4.3): another tab/instance of the SAME browser writing the
// demo store notifies this tab's collections, so a message sent in
// one instance appears in the other without a reload. This is local
// synchronisation only — no realtime, no server, nothing leaves the
// browser. The `storage` event never fires in the writing tab, so
// there is no notification loop.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      notifyAllCollections()
    }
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

/**
 * Synchronous create without the simulated latency (Lot 6). Reserved
 * for the Pomodoro completion path: a finished focus session must be
 * persisted in the same tick as the timer state transition, otherwise
 * closing/reloading the tab during the latency window would lose the
 * session while the timer already moved to the break phase.
 */
export function createRecordImmediate<K extends DemoCollection>(
  collection: K,
  item: ItemOf<K>,
): void {
  const database = readDatabase()
  const records = database[collection] as unknown as ItemOf<K>[]
  records.unshift(item)
  writeDatabase(database)
  notifyCollection(collection)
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

/**
 * Synchronous snapshot of the whole demo database (Lot 8). Reserved
 * for permission checks inside identity helpers that cannot await
 * the simulated latency; UI data still goes through
 * `useDemoCollection`. Same localStorage content, cloned.
 */
export function readDemoDatabaseSync(): DemoDatabase {
  return clone(readDatabase())
}

/**
 * Consistent snapshot of the whole demo database (one latency
 * round-trip instead of one per collection). Used by service
 * layers that need several collections at once (messaging).
 */
export async function loadDemoDatabaseSnapshot(): Promise<DemoDatabase> {
  await delay()
  return clone(readDatabase())
}

/**
 * Atomic multi-collection mutation (Lot 4): the mutator runs on a
 * normalized draft; if it throws, nothing is written. On success
 * the whole database is written once and the listed collections
 * are notified. This is what makes « create conversation +
 * participants » or « send + unarchive » all-or-nothing in the
 * local demo store. A mutator that refuses (guard failure) should
 * return its refusal WITHOUT mutating: the write then only persists
 * the Lot 4 normalization of the stored database.
 */
export async function transactDemoDatabase<T>(
  collections: DemoCollection[],
  mutator: (database: DemoDatabase) => T,
): Promise<T> {
  await delay()
  const database = readDatabase()
  const result = mutator(database)
  writeDatabase(database)
  for (const collection of collections) {
    notifyCollection(collection)
  }
  return clone(result)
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
