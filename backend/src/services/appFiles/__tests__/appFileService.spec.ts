import { Readable } from 'node:stream'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  appFileUrl,
  cleanContentType,
  cleanFileName,
  deleteAppFile,
  openAppFile,
  storeAppFile,
} from '../appFileService'

const repository = vi.hoisted(() => ({
  insert: vi.fn(),
  findById: vi.fn(),
  openDownloadStream: vi.fn(),
  deleteById: vi.fn(),
}))
const apps = vi.hoisted(() => ({ getApp: vi.fn() }))

vi.mock('../../../repositories/appFile/appFileRepository', () => repository)
vi.mock('../../apps/appListService', () => apps)

const document = {
  id: '65f0c0ffee0000000000abcd',
  appId: 'notes',
  userId: 'user-1',
  name: 'chart.png',
  contentType: 'image/png',
  size: 4,
  createdAt: new Date('2026-12-14T10:00:00.000Z'),
}

beforeEach(() => {
  vi.clearAllMocks()
  apps.getApp.mockResolvedValue({
    id: 'notes',
    displayName: 'Notes',
    frontend: null,
    backend: null,
  })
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
  it('stores the bytes for the app and user, and returns the file with its url', async () => {
    repository.insert.mockResolvedValue(document)

    const file = await storeAppFile('notes', 'user-1', {
      name: 'charts/chart.png',
      contentType: 'image/png',
      data: Buffer.from([1, 2, 3, 4]),
    })

    expect(repository.insert).toHaveBeenCalledWith({
      appId: 'notes',
      userId: 'user-1',
      name: 'chart.png',
      contentType: 'image/png',
      data: Buffer.from([1, 2, 3, 4]),
    })
    expect(file).toEqual({
      id: document.id,
      name: 'chart.png',
      contentType: 'image/png',
      size: 4,
      createdAt: '2026-12-14T10:00:00.000Z',
      url: `/resources/notes/files/${document.id}`,
    })
  })

  it('rejects an empty file with APP_FILE_INVALID', async () => {
    await expect(
      storeAppFile('notes', 'user-1', {
        name: 'x',
        contentType: 'image/png',
        data: Buffer.alloc(0),
      }),
    ).rejects.toMatchObject({ errorCode: 'APP_FILE_INVALID', statusCode: 400 })
    expect(repository.insert).not.toHaveBeenCalled()
  })

  it('rejects an app that is not installed, or an id that is not an app id', async () => {
    apps.getApp.mockResolvedValue(null)
    await expect(
      storeAppFile('ghost', 'user-1', {
        name: 'x',
        contentType: 'image/png',
        data: Buffer.from([1]),
      }),
    ).rejects.toMatchObject({ errorCode: 'APP_NOT_FOUND', statusCode: 404 })

    apps.getApp.mockClear()
    await expect(
      storeAppFile('..', 'user-1', { name: 'x', contentType: 'image/png', data: Buffer.from([1]) }),
    ).rejects.toMatchObject({ errorCode: 'APP_NOT_FOUND' })
    expect(apps.getApp).not.toHaveBeenCalled()
    expect(repository.insert).not.toHaveBeenCalled()
  })
})

describe('openAppFile', () => {
  it("opens the owner's file", async () => {
    const stream = Readable.from([Buffer.from([1])])
    repository.findById.mockResolvedValue(document)
    repository.openDownloadStream.mockReturnValue(stream)

    const result = await openAppFile('notes', 'user-1', document.id)

    expect(result.stream).toBe(stream)
    expect(result.file.url).toBe(appFileUrl('notes', document.id))
    expect(repository.openDownloadStream).toHaveBeenCalledWith(document.id)
  })

  it("answers not found for another user's file, another app's file, or no file", async () => {
    repository.findById.mockResolvedValue(document)
    await expect(openAppFile('notes', 'user-2', document.id)).rejects.toMatchObject({
      errorCode: 'APP_FILE_NOT_FOUND',
      statusCode: 404,
    })
    await expect(openAppFile('treasury', 'user-1', document.id)).rejects.toMatchObject({
      errorCode: 'APP_FILE_NOT_FOUND',
    })
    repository.findById.mockResolvedValue(null)
    await expect(openAppFile('notes', 'user-1', 'missing')).rejects.toMatchObject({
      errorCode: 'APP_FILE_NOT_FOUND',
    })
    expect(repository.openDownloadStream).not.toHaveBeenCalled()
  })
})

describe('deleteAppFile', () => {
  it("deletes the owner's file", async () => {
    repository.findById.mockResolvedValue(document)
    repository.deleteById.mockResolvedValue(true)

    await deleteAppFile('notes', 'user-1', document.id)

    expect(repository.deleteById).toHaveBeenCalledWith(document.id)
  })

  it("never deletes another user's file", async () => {
    repository.findById.mockResolvedValue(document)

    await expect(deleteAppFile('notes', 'user-2', document.id)).rejects.toMatchObject({
      errorCode: 'APP_FILE_NOT_FOUND',
    })
    expect(repository.deleteById).not.toHaveBeenCalled()
  })

  it('answers not found when the file went away in between', async () => {
    repository.findById.mockResolvedValue(document)
    repository.deleteById.mockResolvedValue(false)

    await expect(deleteAppFile('notes', 'user-1', document.id)).rejects.toMatchObject({
      errorCode: 'APP_FILE_NOT_FOUND',
    })
  })
})
