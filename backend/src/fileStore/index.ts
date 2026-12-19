import { getAppFilesPath } from '../config/env'
import type { FileStore } from './fileStore'
import { folderFileStore } from './folderFileStore'

export type { FileStore, StoredBytes } from './fileStore'

let store: FileStore | null = null

/**
 * The Hub's file store. Today that's a folder (APP_FILES_PATH); another kind of store, such as
 * S3-compatible storage, would be chosen here from configuration.
 */
export function getFileStore(): FileStore {
  store ??= folderFileStore(getAppFilesPath())
  return store
}

/** Puts a store in place of the configured one; null goes back to the configured one. */
export function setFileStoreForTests(replacement: FileStore | null): void {
  store = replacement
}
