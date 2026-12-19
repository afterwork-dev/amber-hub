import { Readable } from 'node:stream'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FastifyInstance } from 'fastify'
import jwt from 'jsonwebtoken'
import { buildServer } from '../../../buildServer'
import { AppError } from '../../../errors/AppError'
import { appFilesRoutes } from '../appFiles.routes'

const service = vi.hoisted(() => ({
  storeAppFile: vi.fn(),
  openAppFile: vi.fn(),
  deleteAppFile: vi.fn(),
}))

vi.mock('../../../services/appFiles/appFileService', () => service)

vi.mock('../../../config/env', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../config/env')>()
  return { ...actual, getAppFileMaxBytes: () => 1024 }
})

function cookieHeader(): { cookie: string } {
  const token = jwt.sign({ username: 'alice', type: 'access' }, 'test-secret', {
    subject: 'user-1',
  })
  return { cookie: `accessToken=${token}` }
}

const ALICE = { id: 'user-1', username: 'alice' }

const storedFile = {
  id: '65f0c0ffee0000000000abcd',
  name: 'chart.png',
  contentType: 'image/png',
  size: 4,
  createdAt: '2026-12-14T10:00:00.000Z',
  url: '/resources/notes/files/65f0c0ffee0000000000abcd',
}

describe('app file routes', () => {
  let server: FastifyInstance
  const originalJwtSecret = process.env.JWT_SECRET

  beforeAll(async () => {
    process.env.JWT_SECRET = 'test-secret'
    server = await buildServer()
    await server.register(appFilesRoutes, { prefix: '/resources' })
    server.post('/echo', async (request) => ({ body: request.body }))
  })

  afterAll(async () => {
    await server.close()
    process.env.JWT_SECRET = originalJwtSecret
  })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('POST /resources/:appId/files', () => {
    it('requires a signed-in user', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/resources/notes/files?name=chart.png',
        headers: { 'content-type': 'image/png' },
        payload: Buffer.from([1, 2, 3, 4]),
      })

      expect(response.statusCode).toBe(401)
      expect(service.storeAppFile).not.toHaveBeenCalled()
    })

    it('stores the raw body with its name and type, for the signed-in user', async () => {
      service.storeAppFile.mockResolvedValue(storedFile)

      const response = await server.inject({
        method: 'POST',
        url: '/resources/notes/files?name=chart.png',
        headers: { ...cookieHeader(), 'content-type': 'image/png' },
        payload: Buffer.from([1, 2, 3, 4]),
      })

      expect(response.statusCode).toBe(201)
      expect(response.json()).toEqual({ success: true, data: storedFile, error: null })
      expect(service.storeAppFile).toHaveBeenCalledWith('notes', ALICE, {
        name: 'chart.png',
        contentType: 'image/png',
        data: Buffer.from([1, 2, 3, 4]),
      })
    })

    it('takes JSON and text uploads as bytes too', async () => {
      service.storeAppFile.mockResolvedValue(storedFile)

      await server.inject({
        method: 'POST',
        url: '/resources/notes/files?name=data.json',
        headers: { ...cookieHeader(), 'content-type': 'application/json' },
        payload: '{"not":"parsed"}',
      })

      const upload = service.storeAppFile.mock.calls[0]![2]
      expect(Buffer.isBuffer(upload.data)).toBe(true)
      expect(upload.data.toString()).toBe('{"not":"parsed"}')
      expect(upload.contentType).toBe('application/json')
    })

    it('passes an empty body on as empty bytes', async () => {
      service.storeAppFile.mockRejectedValue(
        new AppError('APP_FILE_INVALID', 'The file is empty.', 400),
      )

      const response = await server.inject({
        method: 'POST',
        url: '/resources/notes/files',
        headers: cookieHeader(),
      })

      expect(response.statusCode).toBe(400)
      expect(response.json().error.errorCode).toBe('APP_FILE_INVALID')
      expect(service.storeAppFile.mock.calls[0]![2].data).toEqual(Buffer.alloc(0))
    })

    it('passes on the app’s no as 403 APP_FILE_NOT_ALLOWED', async () => {
      service.storeAppFile.mockRejectedValue(
        new AppError('APP_FILE_NOT_ALLOWED', 'The app does not allow storing this file.', 403),
      )

      const response = await server.inject({
        method: 'POST',
        url: '/resources/notes/files?name=chart.png',
        headers: { ...cookieHeader(), 'content-type': 'image/png' },
        payload: Buffer.from([1, 2, 3, 4]),
      })

      expect(response.statusCode).toBe(403)
      expect(response.json().error.errorCode).toBe('APP_FILE_NOT_ALLOWED')
    })

    it('rejects a body over the limit with APP_FILE_TOO_LARGE, without storing it', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/resources/notes/files?name=big.png',
        headers: { ...cookieHeader(), 'content-type': 'image/png' },
        payload: Buffer.alloc(1025),
      })

      expect(response.statusCode).toBe(413)
      expect(response.json().error.errorCode).toBe('APP_FILE_TOO_LARGE')
      expect(service.storeAppFile).not.toHaveBeenCalled()
    })

    it('rejects an oversized body that has no declared length', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/resources/notes/files?name=big.png',
        headers: { ...cookieHeader(), 'content-type': 'image/png', 'transfer-encoding': 'chunked' },
        payload: Readable.from([Buffer.alloc(600), Buffer.alloc(600)]),
      })

      expect(response.statusCode).toBe(413)
      expect(response.json().error.errorCode).toBe('APP_FILE_TOO_LARGE')
      expect(service.storeAppFile).not.toHaveBeenCalled()
    })

    it('accepts a body of exactly the limit', async () => {
      service.storeAppFile.mockResolvedValue(storedFile)

      const response = await server.inject({
        method: 'POST',
        url: '/resources/notes/files?name=fits.png',
        headers: { ...cookieHeader(), 'content-type': 'image/png' },
        payload: Buffer.alloc(1024),
      })

      expect(response.statusCode).toBe(201)
      expect(service.storeAppFile.mock.calls[0]![2].data).toHaveLength(1024)
    })
  })

  it('keeps the bytes-only parsing to its own routes', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/echo',
      // Outside /resources, the Hub takes a bearer token rather than the cookie.
      headers: { authorization: `Bearer ${cookieHeader().cookie.slice('accessToken='.length)}` },
      payload: { parsed: true },
    })

    expect(response.json()).toEqual({ body: { parsed: true } })
  })

  describe('GET /resources/:appId/files/:fileId', () => {
    it('requires a signed-in user', async () => {
      const response = await server.inject({
        method: 'GET',
        url: `/resources/notes/files/${storedFile.id}`,
      })

      expect(response.statusCode).toBe(401)
    })

    it('serves a file the app allows, with its type, a sandbox and no stale copies', async () => {
      const stream = vi.fn(async () => Readable.from([Buffer.from([1, 2, 3, 4])]))
      service.openAppFile.mockResolvedValue({
        file: { ...storedFile, name: 'Zinseszins Übersicht.png' },
        stream,
      })

      const response = await server.inject({
        method: 'GET',
        url: `/resources/notes/files/${storedFile.id}`,
        headers: cookieHeader(),
      })

      expect(service.openAppFile).toHaveBeenCalledWith('notes', ALICE, storedFile.id)
      expect(response.statusCode).toBe(200)
      expect(response.rawPayload).toEqual(Buffer.from([1, 2, 3, 4]))
      expect(response.headers['content-type']).toBe('image/png')
      expect(response.headers['content-length']).toBe('4')
      // The browser may keep a copy but asks every time, so the app decides on every use.
      expect(response.headers['cache-control']).toBe('private, no-cache')
      expect(response.headers.etag).toBe(`"${storedFile.id}"`)
      expect(response.headers['x-content-type-options']).toBe('nosniff')
      expect(response.headers['content-security-policy']).toMatch(/^sandbox; default-src 'none'/)
      expect(response.headers['content-disposition']).toBe(
        `inline; filename="Zinseszins _bersicht.png"; filename*=UTF-8''Zinseszins%20%C3%9Cbersicht.png`,
      )
    })

    it('answers 304 without the bytes when the browser’s copy is still the file', async () => {
      const stream = vi.fn(async () => Readable.from([Buffer.from([1, 2, 3, 4])]))
      service.openAppFile.mockResolvedValue({ file: storedFile, stream })

      const response = await server.inject({
        method: 'GET',
        url: `/resources/notes/files/${storedFile.id}`,
        headers: { ...cookieHeader(), 'if-none-match': `"${storedFile.id}"` },
      })

      // The app was still asked: a copy is only reused while the app allows it.
      expect(service.openAppFile).toHaveBeenCalledWith('notes', ALICE, storedFile.id)
      expect(response.statusCode).toBe(304)
      expect(response.rawPayload).toHaveLength(0)
      expect(stream).not.toHaveBeenCalled()
    })

    it('answers 404 as plain JSON, without the file’s headers, when its bytes are missing', async () => {
      service.openAppFile.mockResolvedValue({
        file: storedFile,
        stream: async () => {
          throw new AppError(
            'APP_FILE_NOT_FOUND',
            'The requested app file could not be found.',
            404,
          )
        },
      })

      const response = await server.inject({
        method: 'GET',
        url: `/resources/notes/files/${storedFile.id}`,
        headers: cookieHeader(),
      })

      expect(response.statusCode).toBe(404)
      expect(response.json().error.errorCode).toBe('APP_FILE_NOT_FOUND')
      expect(response.headers['content-type']).toMatch(/^application\/json/)
      expect(response.headers.etag).toBeUndefined()
      expect(response.headers['content-disposition']).toBeUndefined()
    })

    it('answers 404 for a file that is missing or the app doesn’t allow', async () => {
      service.openAppFile.mockRejectedValue(
        new AppError('APP_FILE_NOT_FOUND', 'The requested app file could not be found.', 404),
      )

      const response = await server.inject({
        method: 'GET',
        url: `/resources/notes/files/${storedFile.id}`,
        headers: cookieHeader(),
      })

      expect(response.statusCode).toBe(404)
      expect(response.json().error.errorCode).toBe('APP_FILE_NOT_FOUND')
    })
  })

  describe('DELETE /resources/:appId/files/:fileId', () => {
    it('deletes a file the app allows', async () => {
      service.deleteAppFile.mockResolvedValue(undefined)

      const response = await server.inject({
        method: 'DELETE',
        url: `/resources/notes/files/${storedFile.id}`,
        headers: cookieHeader(),
      })

      expect(response.statusCode).toBe(200)
      expect(response.json()).toEqual({ success: true, data: null, error: null })
      expect(service.deleteAppFile).toHaveBeenCalledWith('notes', ALICE, storedFile.id)
    })

    it('requires a signed-in user', async () => {
      const response = await server.inject({
        method: 'DELETE',
        url: `/resources/notes/files/${storedFile.id}`,
      })

      expect(response.statusCode).toBe(401)
      expect(service.deleteAppFile).not.toHaveBeenCalled()
    })
  })
})
