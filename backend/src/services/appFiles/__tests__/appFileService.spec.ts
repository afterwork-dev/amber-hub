import { Readable } from 'node:stream'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { setFileStoreForTests } from '../../../fileStore'
import {
  appFileUrl,
  cleanContentType,
  cleanFileName,
  deleteAppFile,
  openAppFile,
  storeAppFile,
} from '../appFileService'

const repository = vi.hoisted(() => ({
  newId: vi.fn(),
  insert: vi.fn(),
  findById: vi.fn(),
  deleteById: vi.fn(),
}))
const store = {
  ensureReady: vi.fn(),
  write: vi.fn(),
  open: vi.fn(),
  delete: vi.fn(),
  list: vi.fn(),
}
setFileStoreForTests(store)
afterAll(() => setFileStoreForTests(null))
const apps = vi.hoisted(() => ({ getApp: vi.fn() }))
const backends = vi.hoisted(() => ({ checkFileAccess: vi.fn() }))

vi.mock('../../../repositories/appFile/appFileRepository', () => repository)
vi.mock('../../apps/appListService', () => apps)
vi.mock('../../appBackends/appBackendManager', () => backends)

const ALICE = { id: 'user-1', username: 'alice' }
const BOB = { id: 'user-2', username: 'bob' }

const document = {
  id: '65f0c0ffee0000000000abcd',
  appId: 'notes',
  uploadedBy: 'user-1',
  name: 'chart.png',
  contentType: 'image/png',
  size: 4,
  createdAt: new Date('2026-12-14T10:00:00.000Z'),
}

/** The file as the app's check is asked about it. */
const asked = {
  id: document.id,
  name: 'chart.png',
  contentType: 'image/png',
  size: 4,
  createdAt: '2026-12-14T10:00:00.000Z',
  uploadedBy: 'user-1',
}

beforeEach(() => {
  vi.clearAllMocks()
  apps.getApp.mockResolvedValue({
    id: 'notes',
    displayName: 'Notes',
    frontend: null,
    backend: { entry: 'backend/index.js' },
  })
  backends.checkFileAccess.mockResolvedValue(true)
  repository.newId.mockReturnValue(document.id)
  store.write.mockResolvedValue(undefined)
  store.delete.mockResolvedValue(true)
})

describe('cleanFileName', () => {
  it('keeps only the last path segment, without control characters', () => {
    expect(cleanFileName('../../etc/passwd')).toBe('passwd')
    expect(cleanFileName('C:\\Users\\me\\chart.png')).toBe('chart.png')
    expect(cleanFileName('line\nbreak\u0000.png')).toBe('linebreak.png')
    expect(cleanFileName('Zinseszins Übersicht.png')).toBe('Zinseszins Übersicht.png')
  })

  it('falls back to "file" and caps the length at 200', () => {
    expect(cleanFileName(undefined)).toBe('file')
    expect(cleanFileName('  ')).toBe('file')
    expect(cleanFileName('dir/')).toBe('file')
    expect(cleanFileName('a'.repeat(300))).toHaveLength(200)
  })
})

describe('cleanContentType', () => {
  it('keeps a valid type, lowercased, and replaces anything else with octet-stream', () => {
    expect(cleanContentType('image/PNG')).toBe('image/png')
    expect(cleanContentType('text/plain; charset=utf-8')).toBe('text/plain; charset=utf-8')
    expect(cleanContentType(undefined)).toBe('application/octet-stream')
    expect(cleanContentType('')).toBe('application/octet-stream')
    expect(cleanContentType('not a type')).toBe('application/octet-stream')
    expect(cleanContentType('image/png\r\nX-Evil: 1')).toBe('application/octet-stream')
  })
})

describe('storeAppFile', () => {
  const upload = {
    name: 'charts/chart.png',
    contentType: 'image/png',
    data: Buffer.from([1, 2, 3, 4]),
  }

  it('asks the app, writes the bytes, then records the file with who uploaded it', async () => {
    repository.insert.mockResolvedValue(document)

    const file = await storeAppFile('notes', ALICE, upload)

    expect(backends.checkFileAccess).toHaveBeenCalledWith('notes', {
      action: 'store',
      user: ALICE,
      file: { name: 'chart.png', contentType: 'image/png', size: 4 },
    })
    expect(store.write).toHaveBeenCalledWith(`notes/${document.id}`, Buffer.from([1, 2, 3, 4]))
    expect(repository.insert).toHaveBeenCalledWith({
      id: document.id,
      appId: 'notes',
      uploadedBy: 'user-1',
      name: 'chart.png',
      contentType: 'image/png',
      size: 4,
    })
    // Bytes first, so a recorded file always has them.
    expect(store.write.mock.invocationCallOrder[0]).toBeLessThan(
      repository.insert.mock.invocationCallOrder[0]!,
    )
    expect(file).toEqual({
      id: document.id,
      name: 'chart.png',
      contentType: 'image/png',
      size: 4,
      createdAt: '2026-12-14T10:00:00.000Z',
      url: `/resources/notes/files/${document.id}`,
    })
  })

  it('takes the bytes back out when the file can’t be recorded', async () => {
    const failure = new Error('mongo down')
    repository.insert.mockRejectedValue(failure)

    await expect(storeAppFile('notes', ALICE, upload)).rejects.toBe(failure)
    expect(store.delete).toHaveBeenCalledWith(`notes/${document.id}`)
  })

  it('records nothing when the bytes can’t be written', async () => {
    const failure = new Error('disk full')
    store.write.mockRejectedValue(failure)

    await expect(storeAppFile('notes', ALICE, upload)).rejects.toBe(failure)
    expect(repository.insert).not.toHaveBeenCalled()
  })

  it('stores nothing when the app says no', async () => {
    backends.checkFileAccess.mockResolvedValue(false)
    await expect(storeAppFile('notes', ALICE, upload)).rejects.toMatchObject({
      errorCode: 'APP_FILE_NOT_ALLOWED',
      statusCode: 403,
    })
    expect(store.write).not.toHaveBeenCalled()
    expect(repository.insert).not.toHaveBeenCalled()
  })

  it('stores nothing when the app can’t be asked, and says why', async () => {
    const down = Object.assign(new Error('down'), { errorCode: 'APP_BACKEND_CRASHED' })
    backends.checkFileAccess.mockRejectedValue(down)
    await expect(storeAppFile('notes', ALICE, upload)).rejects.toBe(down)
    expect(repository.insert).not.toHaveBeenCalled()
  })

  it('rejects an empty file with APP_FILE_INVALID', async () => {
    await expect(
      storeAppFile('notes', ALICE, { name: 'x', contentType: 'image/png', data: Buffer.alloc(0) }),
    ).rejects.toMatchObject({ errorCode: 'APP_FILE_INVALID', statusCode: 400 })
    expect(backends.checkFileAccess).not.toHaveBeenCalled()
    expect(store.write).not.toHaveBeenCalled()
    expect(repository.insert).not.toHaveBeenCalled()
  })

  it('rejects an app that is not installed, or an id that is not an app id', async () => {
    apps.getApp.mockResolvedValue(null)
    await expect(storeAppFile('ghost', ALICE, upload)).rejects.toMatchObject({
      errorCode: 'APP_NOT_FOUND',
      statusCode: 404,
    })

    apps.getApp.mockClear()
    await expect(storeAppFile('..', ALICE, upload)).rejects.toMatchObject({
      errorCode: 'APP_NOT_FOUND',
    })
    expect(apps.getApp).not.toHaveBeenCalled()
    expect(repository.insert).not.toHaveBeenCalled()
  })
})

describe('openAppFile', () => {
  it('opens a file the app lets the user read', async () => {
    const stream = Readable.from([Buffer.from([1])])
    repository.findById.mockResolvedValue(document)
    store.open.mockResolvedValue(stream)

    const result = await openAppFile('notes', BOB, document.id)

    expect(backends.checkFileAccess).toHaveBeenCalledWith('notes', {
      action: 'read',
      user: BOB,
      file: asked,
    })
    expect(result.file.url).toBe(appFileUrl('notes', document.id))
    // The bytes are only opened when they're sent.
    expect(store.open).not.toHaveBeenCalled()
    expect(await result.stream()).toBe(stream)
    expect(store.open).toHaveBeenCalledWith(`notes/${document.id}`)
  })

  it('answers not found when a recorded file’s bytes are missing', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    repository.findById.mockResolvedValue(document)
    store.open.mockResolvedValue(null)

    const result = await openAppFile('notes', ALICE, document.id)

    await expect(result.stream()).rejects.toMatchObject({ errorCode: 'APP_FILE_NOT_FOUND' })
    expect(quiet).toHaveBeenCalled()
    quiet.mockRestore()
  })

  it('answers not found when the app says no, can’t answer, or the file isn’t the app’s', async () => {
    repository.findById.mockResolvedValue(document)
    backends.checkFileAccess.mockResolvedValueOnce(false)
    await expect(openAppFile('notes', BOB, document.id)).rejects.toMatchObject({
      errorCode: 'APP_FILE_NOT_FOUND',
      statusCode: 404,
    })
    backends.checkFileAccess.mockRejectedValueOnce(new Error('timeout'))
    await expect(openAppFile('notes', ALICE, document.id)).rejects.toMatchObject({
      errorCode: 'APP_FILE_NOT_FOUND',
    })

    backends.checkFileAccess.mockClear()
    await expect(openAppFile('treasury', ALICE, document.id)).rejects.toMatchObject({
      errorCode: 'APP_FILE_NOT_FOUND',
    })
    repository.findById.mockResolvedValue(null)
    await expect(openAppFile('notes', ALICE, 'missing')).rejects.toMatchObject({
      errorCode: 'APP_FILE_NOT_FOUND',
    })
    // Another app's file, or none: that app isn't even asked.
    expect(backends.checkFileAccess).not.toHaveBeenCalled()
    expect(store.open).not.toHaveBeenCalled()
  })
})

describe('deleteAppFile', () => {
  it('deletes a file the app lets the user delete', async () => {
    repository.findById.mockResolvedValue(document)
    repository.deleteById.mockResolvedValue(true)

    await deleteAppFile('notes', ALICE, document.id)

    expect(backends.checkFileAccess).toHaveBeenCalledWith('notes', {
      action: 'delete',
      user: ALICE,
      file: asked,
    })
    expect(repository.deleteById).toHaveBeenCalledWith(document.id)
    expect(store.delete).toHaveBeenCalledWith(`notes/${document.id}`)
    // The record first: once it's gone, the file is gone for everyone.
    expect(repository.deleteById.mock.invocationCallOrder[0]).toBeLessThan(
      store.delete.mock.invocationCallOrder[0]!,
    )
  })

  it('counts the file as deleted even when its bytes can’t be removed', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    repository.findById.mockResolvedValue(document)
    repository.deleteById.mockResolvedValue(true)
    store.delete.mockRejectedValue(new Error('read-only file system'))

    await expect(deleteAppFile('notes', ALICE, document.id)).resolves.toBeUndefined()
    expect(quiet).toHaveBeenCalled()
    quiet.mockRestore()
  })

  it('never deletes a file the app doesn’t let the user delete', async () => {
    repository.findById.mockResolvedValue(document)
    backends.checkFileAccess.mockResolvedValue(false)

    await expect(deleteAppFile('notes', BOB, document.id)).rejects.toMatchObject({
      errorCode: 'APP_FILE_NOT_FOUND',
    })
    expect(repository.deleteById).not.toHaveBeenCalled()
    expect(store.delete).not.toHaveBeenCalled()
  })

  it('answers not found when the file went away in between', async () => {
    repository.findById.mockResolvedValue(document)
    repository.deleteById.mockResolvedValue(false)

    await expect(deleteAppFile('notes', ALICE, document.id)).rejects.toMatchObject({
      errorCode: 'APP_FILE_NOT_FOUND',
    })
    expect(store.delete).not.toHaveBeenCalled()
  })
})
