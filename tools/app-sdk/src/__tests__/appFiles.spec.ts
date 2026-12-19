import { afterEach, describe, expect, it, vi } from 'vitest'
import { appFileUrl, deleteAppFile, uploadAppFile } from '../appFiles'

const stored = {
  id: '65f0c0ffee0000000000abcd',
  name: 'chart.png',
  contentType: 'image/png',
  size: 3,
  createdAt: '2026-12-14T10:00:00.000Z',
  url: '/resources/notes/files/65f0c0ffee0000000000abcd',
}

function mockFetch(status: number, json: () => Promise<unknown>) {
  const fetchMock = vi.fn().mockResolvedValue({ status, json })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('appFileUrl', () => {
  it("is the file's place under the app's resources", () => {
    expect(appFileUrl('notes', 'abc')).toBe('/resources/notes/files/abc')
    expect(appFileUrl('notes', 'a/b')).toBe('/resources/notes/files/a%2Fb')
  })
})

describe('uploadAppFile', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('posts the bytes with their type and the file name, and resolves with the stored file', async () => {
    const fetchMock = mockFetch(201, () =>
      Promise.resolve({ success: true, data: stored, error: null }),
    )
    const file = new File([new Uint8Array([1, 2, 3])], 'chart 1.png', { type: 'image/png' })

    const result = await uploadAppFile('notes', file)

    expect(result).toEqual(stored)
    expect(fetchMock).toHaveBeenCalledWith('/resources/notes/files?name=chart+1.png', {
      method: 'POST',
      headers: { 'Content-Type': 'image/png' },
      body: file,
    })
  })

  it('takes a name for a plain Blob, such as a pasted image, and sends no name without one', async () => {
    const fetchMock = mockFetch(201, () =>
      Promise.resolve({ success: true, data: stored, error: null }),
    )
    const blob = new Blob([new Uint8Array([1])], { type: 'image/png' })

    await uploadAppFile('notes', blob, { name: 'pasted.png' })
    await uploadAppFile('notes', new Blob([new Uint8Array([1])]))

    expect(fetchMock.mock.calls[0]![0]).toBe('/resources/notes/files?name=pasted.png')
    expect(fetchMock.mock.calls[1]![0]).toBe('/resources/notes/files')
    expect(fetchMock.mock.calls[1]![1].headers).toBeUndefined()
  })

  it("rejects with the Hub's error code", async () => {
    mockFetch(413, () =>
      Promise.resolve({
        success: false,
        data: null,
        error: { errorCode: 'APP_FILE_TOO_LARGE', errorMessage: 'Too large' },
      }),
    )

    await expect(uploadAppFile('notes', new Blob(['x']))).rejects.toMatchObject({
      errorCode: 'APP_FILE_TOO_LARGE',
      errorMessage: 'Too large',
    })
  })

  it("reads a proxy's own 413 page as APP_FILE_TOO_LARGE", async () => {
    mockFetch(413, () => Promise.reject(new SyntaxError('Unexpected token <')))

    await expect(uploadAppFile('notes', new Blob(['x']))).rejects.toMatchObject({
      errorCode: 'APP_FILE_TOO_LARGE',
    })
  })

  it('rejects with APP_API_TRANSPORT_ERROR when the Hub is unreachable or unreadable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(uploadAppFile('notes', new Blob(['x']))).rejects.toMatchObject({
      errorCode: 'APP_API_TRANSPORT_ERROR',
      errorMessage: 'Failed to fetch',
    })

    mockFetch(502, () => Promise.reject(new SyntaxError('Unexpected token <')))
    await expect(uploadAppFile('notes', new Blob(['x']))).rejects.toMatchObject({
      errorCode: 'APP_API_TRANSPORT_ERROR',
    })
  })
})

describe('deleteAppFile', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('deletes the file at its url', async () => {
    const fetchMock = mockFetch(200, () =>
      Promise.resolve({ success: true, data: null, error: null }),
    )

    await expect(deleteAppFile('notes', 'abc')).resolves.toBeUndefined()
    expect(fetchMock).toHaveBeenCalledWith('/resources/notes/files/abc', { method: 'DELETE' })
  })

  it('rejects with APP_FILE_NOT_FOUND for a file that is gone', async () => {
    mockFetch(404, () =>
      Promise.resolve({
        success: false,
        data: null,
        error: { errorCode: 'APP_FILE_NOT_FOUND', errorMessage: 'Not found' },
      }),
    )

    await expect(deleteAppFile('notes', 'abc')).rejects.toMatchObject({
      errorCode: 'APP_FILE_NOT_FOUND',
    })
  })
})
