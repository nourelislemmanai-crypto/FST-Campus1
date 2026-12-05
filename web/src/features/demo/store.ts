import { seedDatabase } from './seed'
import type { DemoCollection, DemoDatabase } from './types'

const STORAGE_KEY = 'fst-campus-demo-db-v1'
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
  return clone(database[collection])
}

export async function resetDemoData(): Promise<void> {
  await delay()
  window.localStorage.removeItem(STORAGE_KEY)
}

export function hasLocalDemoChanges(): boolean {
  try {
    return Boolean(window.localStorage.getItem(STORAGE_KEY))
  } catch {
    return false
  }
}
