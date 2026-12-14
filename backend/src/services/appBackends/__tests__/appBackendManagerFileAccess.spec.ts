import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  checkFileAccess,
  resetAppBackendsForTests,
  startBackendIfDeclared,
} from '../appBackendManager'

const storage = vi.hoisted(() => ({ path: '' }))

vi.mock('../../../config/env', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../config/env')>()
  return { ...actual, getAppsStoragePath: () => storage.path }
})

const FIXTURES_DIR = join(dirname(fileURLToPath(import.meta.url)), 'fixtures')
const ALICE = { id: 'user-1', username: 'alice' }
const BOB = { id: 'user-2', username: 'bob' }
const STORED = {
  id: 'file-1',
  name: 'chart.png',
  contentType: 'image/png',
  size: 4,
  createdAt: '2026-12-14T10:00:00.000Z',
  uploadedBy: 'user-1',
}

async function installFixtureApp(appId: string, fixtureFile: string | null): Promise<void> {
  const appDir = join(storage.path, appId)
  await mkdir(appDir, { recursive: true })
  const manifest = { id: appId, displayName: appId, version: '1.0.0' }
  await writeFile(
    join(appDir, 'manifest.json'),
    JSON.stringify(fixtureFile ? { ...manifest, backend: { entry: 'index.js' } } : manifest),
    'utf-8',
  )
  if (fixtureFile) {
    await copyFile(join(FIXTURES_DIR, fixtureFile), join(appDir, 'index.js'))
  }
}

describe('appBackendManager file access', () => {
  beforeEach(async () => {
    storage.path = await mkdtemp(join(tmpdir(), 'app-backend-file-access-'))
  })

  afterEach(async () => {
    resetAppBackendsForTests()
    await rm(storage.path, { recursive: true, force: true })
  })

  it("answers with the app's own check", async () => {
    await installFixtureApp('files-app', 'fileAccessApp.js')
    await startBackendIfDeclared('files-app')

    const small = { name: 'a.png', contentType: 'image/png', size: 10 }
    const big = { ...small, size: 11 }
    expect(await checkFileAccess('files-app', { action: 'store', user: BOB, file: small })).toBe(
      true,
    )
    expect(await checkFileAccess('files-app', { action: 'store', user: BOB, file: big })).toBe(
      false,
    )

    expect(await checkFileAccess('files-app', { action: 'read', user: ALICE, file: STORED })).toBe(
      true,
    )
    expect(await checkFileAccess('files-app', { action: 'read', user: BOB, file: STORED })).toBe(
      false,
    )
    expect(await checkFileAccess('files-app', { action: 'delete', user: BOB, file: STORED })).toBe(
      false,
    )
  })

  it('says no for an app whose backend has no check', async () => {
    await installFixtureApp('echo-app', 'echoApp.js')
    await startBackendIfDeclared('echo-app')

    expect(await checkFileAccess('echo-app', { action: 'read', user: ALICE, file: STORED })).toBe(
      false,
    )
  })

  it('rejects when the app has no backend to ask', async () => {
    await installFixtureApp('frontend-only', null)

    await expect(
      checkFileAccess('frontend-only', { action: 'read', user: ALICE, file: STORED }),
    ).rejects.toMatchObject({ errorCode: 'APP_BACKEND_NOT_DECLARED' })
    await expect(
      checkFileAccess('ghost', { action: 'read', user: ALICE, file: STORED }),
    ).rejects.toMatchObject({ errorCode: 'APP_NOT_FOUND' })
  })
})
