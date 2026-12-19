import { randomUUID } from 'node:crypto'
import { constants, createWriteStream } from 'node:fs'
import { access, mkdir, open, readdir, rename, rm, stat, unlink, writeFile } from 'node:fs/promises'
import { dirname, join, relative, sep } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { assertFileKey, isFileKey, type FileStore, type StoredBytes } from './fileStore'

/** Half-written files wait here, inside the store, so moving them into place is atomic. */
const INCOMING = '.incoming'

function isMissing(error: unknown): boolean {
  return (error as NodeJS.ErrnoException | null)?.code === 'ENOENT'
}

/**
 * A store in a plain folder: each key is a file at that path under `root`, so
 * `notes/65f0c0ffee0000000000abcd` is `<root>/notes/65f0c0ffee0000000000abcd`. In the Docker image
 * the folder is a volume, like MongoDB's data.
 */
export function folderFileStore(root: string): FileStore {
  const incoming = join(root, INCOMING)

  function pathOf(key: string): string {
    assertFileKey(key)
    return join(root, ...key.split('/'))
  }

  async function* walk(dir: string): AsyncGenerator<StoredBytes> {
    let entries
    try {
      entries = await readdir(dir, { withFileTypes: true })
    } catch (error) {
      if (isMissing(error)) return
      throw error
    }
    for (const entry of entries) {
      const path = join(dir, entry.name)
      if (entry.isDirectory()) {
        if (dir === root && entry.name === INCOMING) continue
        yield* walk(path)
      } else if (entry.isFile()) {
        const key = relative(root, path).split(sep).join('/')
        // Anything else in the folder isn't the store's: leave it out rather than guess.
        if (isFileKey(key)) {
          yield { key, size: (await stat(path)).size }
        }
      }
    }
  }

  return {
    async ensureReady() {
      try {
        await mkdir(root, { recursive: true })
        // Files left half-written by a crash are of no use to anyone.
        await rm(incoming, { recursive: true, force: true })
        await mkdir(incoming)
        await access(root, constants.R_OK | constants.W_OK)
      } catch (cause) {
        throw new Error(`App file storage at ${root} can't be used: check APP_FILES_PATH`, {
          cause,
        })
      }
    },

    async write(key, data) {
      const target = pathOf(key)
      const temporary = join(incoming, randomUUID())
      await mkdir(incoming, { recursive: true })
      try {
        if (Buffer.isBuffer(data)) {
          await writeFile(temporary, data, { flag: 'wx' })
        } else {
          await pipeline(data, createWriteStream(temporary, { flags: 'wx' }))
        }
        await mkdir(dirname(target), { recursive: true })
        await rename(temporary, target)
      } catch (error) {
        await rm(temporary, { force: true })
        throw error
      }
    },

    async open(key) {
      try {
        const handle = await open(pathOf(key), 'r')
        return handle.createReadStream()
      } catch (error) {
        if (isMissing(error)) return null
        throw error
      }
    },

    async delete(key) {
      try {
        await unlink(pathOf(key))
        return true
      } catch (error) {
        if (isMissing(error)) return false
        throw error
      }
    },

    list() {
      return walk(root)
    },
  }
}
