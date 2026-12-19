import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { chmod, mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { folderFileStore } from '../folderFileStore'
import type { FileStore } from '../fileStore'

let root: string
let store: FileStore

async function readAll(stream: Readable): Promise<Buffer> {
  const chunks: Buffer[] = []
  for await (const chunk of stream) chunks.push(chunk as Buffer)
  return Buffer.concat(chunks)
}

async function listAll(): Promise<{ key: string; size: number }[]> {
  const found = []
  for await (const entry of store.list()) found.push(entry)
  return found.sort((a, b) => a.key.localeCompare(b.key))
}

beforeEach(async () => {
  root = join(await mkdtemp(join(tmpdir(), 'file-store-')), 'files')
  store = folderFileStore(root)
  await store.ensureReady()
})

afterEach(async () => {
  await rm(join(root, '..'), { recursive: true, force: true })
})

describe('folderFileStore', () => {
  it('stores bytes under a key as a file at that path, and reads them back identical', async () => {
    const data = Buffer.from([0, 1, 2, 250, 255])
    await store.write('notes/65f0c0ffee0000000000abcd', data)

    expect(await readdir(join(root, 'notes'))).toEqual(['65f0c0ffee0000000000abcd'])
    expect(await readAll((await store.open('notes/65f0c0ffee0000000000abcd'))!)).toEqual(data)
  })

  it('stores a stream as well as a buffer, also a large one', async () => {
    const big = Buffer.alloc(3 * 1024 * 1024, 7)
    await store.write('notes/big', Readable.from([big.subarray(0, 1000), big.subarray(1000)]))

    const read = await readAll((await store.open('notes/big'))!)
    // equals(), not toEqual(): comparing 3 MiB element by element takes seconds.
    expect(read.length).toBe(big.length)
    expect(read.equals(big)).toBe(true)
  })

  it('answers null for a key with nothing stored', async () => {
    expect(await store.open('notes/missing')).toBeNull()
  })

  it('deletes, and says whether there was anything to delete', async () => {
    await store.write('notes/a', Buffer.from('a'))

    expect(await store.delete('notes/a')).toBe(true)
    expect(await store.open('notes/a')).toBeNull()
    expect(await store.delete('notes/a')).toBe(false)
  })

  it('lists every key with its size, for a backup', async () => {
    await store.write('notes/a', Buffer.from('aaa'))
    await store.write('notes/b', Buffer.from('b'))
    await store.write('treasury/c', Buffer.from('cc'))

    expect(await listAll()).toEqual([
      { key: 'notes/a', size: 3 },
      { key: 'notes/b', size: 1 },
      { key: 'treasury/c', size: 2 },
    ])
  })

  it('leaves files that aren’t its own out of the list', async () => {
    await store.write('notes/a', Buffer.from('a'))
    await writeFile(join(root, 'notes', 'README.txt'), 'not a key')
    await writeFile(join(root, '.incoming', 'half-written'), 'x')

    expect(await listAll()).toEqual([{ key: 'notes/a', size: 1 }])
  })

  it('lists nothing for a folder that doesn’t exist yet', async () => {
    const empty = folderFileStore(join(root, 'never-created'))
    const found = []
    for await (const entry of empty.list()) found.push(entry)
    expect(found).toEqual([])
  })

  it('refuses keys that could reach outside the folder or aren’t keys', async () => {
    for (const key of ['../escape', 'notes/../../x', '/abs', 'Notes/A', 'notes//a', '', 'a.png']) {
      await expect(store.write(key, Buffer.from('x'))).rejects.toThrow(TypeError)
      await expect(store.open(key)).rejects.toThrow(TypeError)
      await expect(store.delete(key)).rejects.toThrow(TypeError)
    }
  })

  it('leaves nothing behind when a write fails half way', async () => {
    const failing = new Readable({
      read() {
        this.push(Buffer.from('part'))
        this.destroy(new Error('connection lost'))
      },
    })

    await expect(store.write('notes/broken', failing)).rejects.toThrow('connection lost')
    expect(await store.open('notes/broken')).toBeNull()
    expect(await readdir(join(root, '.incoming'))).toEqual([])
    expect(await listAll()).toEqual([])
  })

  it('clears half-written files from an earlier run when it gets ready', async () => {
    await writeFile(join(root, '.incoming', 'from-a-crash'), 'x')

    await store.ensureReady()

    expect(await readdir(join(root, '.incoming'))).toEqual([])
  })

  it('creates its folder when it gets ready', async () => {
    const nested = folderFileStore(join(root, 'a', 'b'))
    await nested.ensureReady()
    await nested.write('notes/x', Buffer.from('x'))
    expect(await readAll((await nested.open('notes/x'))!)).toEqual(Buffer.from('x'))
  })

  it('fails to get ready, naming the folder and the setting, when it can’t be used', async () => {
    const notAFolder = join(root, 'a-file')
    await writeFile(notAFolder, 'x')

    await expect(folderFileStore(notAFolder).ensureReady()).rejects.toThrow(
      `App file storage at ${notAFolder} can't be used: check APP_FILES_PATH`,
    )
  })

  it('fails to get ready when it can’t write to its folder', async () => {
    if (process.getuid?.() === 0) return // root may write anywhere
    const locked = join(root, 'locked')
    await mkdir(locked)
    await chmod(locked, 0o500)
    try {
      await expect(folderFileStore(join(locked, 'files')).ensureReady()).rejects.toThrow(
        'check APP_FILES_PATH',
      )
    } finally {
      await chmod(locked, 0o700)
    }
  })
})
