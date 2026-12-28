import type {
  AppStorage,
  AppStorageError,
  StorableRecord,
  StorageFilter,
  StoredRecord,
} from '@amber-hub/app-sdk/backend'

function notFound(id: string): AppStorageError {
  const error = new Error(`no record ${id}`) as AppStorageError
  error.name = 'AppStorageError'
  error.errorCode = 'APP_STORAGE_RECORD_NOT_FOUND'
  error.errorMessage = error.message
  return error
}

/** App storage in memory, with the Hub's rules: equality filters, store-with-id replaces. */
export function memoryStorage(): AppStorage & {
  collections: Map<string, Map<string, StoredRecord>>
} {
  const collections = new Map<string, Map<string, StoredRecord>>()
  let nextId = 1
  const collection = (name: string) => {
    if (!collections.has(name)) collections.set(name, new Map())
    return collections.get(name)!
  }
  const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

  return {
    collections,
    async store(name: string, record: StorableRecord) {
      const records = collection(name)
      if (record.id !== undefined && !records.has(record.id)) throw notFound(record.id)
      const id = record.id ?? `${name}-${nextId++}`
      const stored = copy({ ...record, id }) as StoredRecord
      records.set(id, stored)
      return copy(stored)
    },
    async query(name: string, filter: StorageFilter = {}) {
      return [...collection(name).values()]
        .filter((record) =>
          Object.entries(filter).every(([key, value]) => (record[key] ?? null) === value),
        )
        .map(copy)
    },
    async remove(name: string, id: string) {
      if (!collection(name).delete(id)) throw notFound(id)
    },
  }
}
