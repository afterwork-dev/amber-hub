import type { Readable } from 'node:stream'

/**
 * Where the Hub keeps the bytes of stored files. What a file is (its name, type, app and
 * uploader) lives in MongoDB; a store only maps keys to bytes, so the folder it starts with can
 * be swapped for another kind, such as S3-compatible storage, without touching anything else.
 *
 * Keys are lowercase path segments of letters, digits and dashes, such as
 * `notes/65f0c0ffee0000000000abcd`. Each key is written once and never changed.
 */
export interface FileStore {
  /** Makes sure the store can be used, and fails with a clear message if it can't. */
  ensureReady(): Promise<void>
  /** Stores bytes under a key. Readers see all of them or nothing, never a part. */
  write(key: string, data: Buffer | Readable): Promise<void>
  /** Opens a key's bytes for reading, or answers null when nothing is stored under it. */
  open(key: string): Promise<Readable | null>
  /** Deletes a key's bytes. False when nothing was stored under it. */
  delete(key: string): Promise<boolean>
  /** Every key with its size, in no particular order: what a backup has to take along. */
  list(): AsyncIterable<StoredBytes>
}

export interface StoredBytes {
  key: string
  size: number
}

const KEY_PATTERN = /^[a-z0-9-]+(\/[a-z0-9-]+)*$/

export function isFileKey(key: string): boolean {
  return KEY_PATTERN.test(key)
}

export function assertFileKey(key: string): void {
  if (!isFileKey(key)) {
    throw new TypeError(`Not a file key: ${JSON.stringify(key)}`)
  }
}
