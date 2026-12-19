import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import type { FastifyInstance } from 'fastify'
import jwt from 'jsonwebtoken'
import { buildServer } from '../../../buildServer'
import { setFileStoreForTests } from '../../../fileStore'
import { folderFileStore } from '../../../fileStore/folderFileStore'
import { appFilesRoutes } from '../appFiles.routes'

// The whole way from an upload to the folder and back, with only MongoDB and the app's backend
// standing in: metadata in a map, and an app that lets its users do anything.
const records = vi.hoisted(() => new Map<string, Record<string, unknown>>())

vi.mock('../../../repositories/appFile/appFileRepository', () => ({
  newId: () => '65f0c0ffee0000000000abcd',
  insert: async (file: Record<string, unknown>) => {
    const record = { ...file, createdAt: new Date('2026-12-19T10:00:00.000Z') }
    records.set(file.id as string, record)
    return record
  },
  findById: async (id: string) => records.get(id) ?? null,
  deleteById: async (id: string) => records.delete(id),
}))
vi.mock('../../../services/apps/appListService', () => ({
  getApp: async (id: string) => ({ id, displayName: id, frontend: null, backend: null }),
}))
vi.mock('../../../services/appBackends/appBackendManager', () => ({
  checkFileAccess: async () => true,
}))

function cookieHeader(): { cookie: string } {
  const token = jwt.sign({ username: 'alice', type: 'access' }, 'test-secret', {
    subject: 'user-1',
  })
  return { cookie: `accessToken=${token}` }
}

describe('app files in a folder', () => {
  let server: FastifyInstance
  let root: string
  const originalJwtSecret = process.env.JWT_SECRET

  beforeAll(async () => {
    process.env.JWT_SECRET = 'test-secret'
    root = await mkdtemp(join(tmpdir(), 'app-files-'))
    const store = folderFileStore(root)
    await store.ensureReady()
    setFileStoreForTests(store)
    server = await buildServer()
    await server.register(appFilesRoutes, { prefix: '/resources' })
  })

  afterAll(async () => {
    await server.close()
    setFileStoreForTests(null)
    await rm(root, { recursive: true, force: true })
    process.env.JWT_SECRET = originalJwtSecret
  })

  it('stores the bytes as a file under the app, serves them back, and deletes them', async () => {
    const bytes = Buffer.from([137, 80, 78, 71, 0, 255])

    const upload = await server.inject({
      method: 'POST',
      url: '/resources/notes/files?name=chart.png',
      headers: { ...cookieHeader(), 'content-type': 'image/png' },
      payload: bytes,
    })
    expect(upload.statusCode).toBe(201)
    const { id } = upload.json().data
    expect(await readFile(join(root, 'notes', id))).toEqual(bytes)

    const download = await server.inject({
      method: 'GET',
      url: `/resources/notes/files/${id}`,
      headers: cookieHeader(),
    })
    expect(download.statusCode).toBe(200)
    expect(download.rawPayload).toEqual(bytes)
    expect(download.headers['content-type']).toBe('image/png')

    const removal = await server.inject({
      method: 'DELETE',
      url: `/resources/notes/files/${id}`,
      headers: cookieHeader(),
    })
    expect(removal.statusCode).toBe(200)
    expect(await readdir(join(root, 'notes'))).toEqual([])
    expect(records.size).toBe(0)
  })
})
