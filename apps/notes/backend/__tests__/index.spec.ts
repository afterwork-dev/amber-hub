import { describe, expect, it } from 'vitest'
import type {
  AppManager,
  AppRouteHandler,
  FileAccessHandler,
  RouteContext,
} from '@amber-hub/app-sdk/backend'
import init from '../index'
import { memoryStorage } from './memoryStorage'

function start() {
  const routes = new Map<string, AppRouteHandler>()
  let fileAccess: FileAccessHandler | undefined
  const appManager: AppManager = {
    storage: memoryStorage(),
    registerRoute(method, path, handler) {
      routes.set(`${method} ${path}`, handler as AppRouteHandler)
    },
    registerTool() {},
    registerFileAccess(handler) {
      fileAccess = handler
    },
  }
  init(appManager)
  const call = async (route: string, context: Partial<RouteContext> = {}) => {
    const handler = routes.get(route)
    if (!handler) throw new Error(`no route ${route}`)
    return handler({
      user: { id: 'u1', username: 'alice' },
      query: {},
      body: undefined,
      ...context,
    })
  }
  return { routes, call, fileAccess }
}

describe('notes backend', () => {
  it('registers the page routes', () => {
    expect([...start().routes.keys()]).toEqual([
      'GET /pages',
      'POST /pages',
      'GET /page',
      'PUT /page',
      'DELETE /page',
    ])
  })

  it('keeps pictures to whoever added them', () => {
    const { fileAccess } = start()
    const file = {
      id: 'f1',
      name: 'chart.png',
      contentType: 'image/png',
      size: 4,
      createdAt: '2026-12-14T10:00:00.000Z',
      uploadedBy: 'u1',
    }
    expect(fileAccess?.({ action: 'read', user: { id: 'u1', username: 'alice' }, file })).toBe(true)
    expect(fileAccess?.({ action: 'read', user: { id: 'u2', username: 'bob' }, file })).toBe(false)
  })

  it('creates, lists, reads, changes and deletes a page', async () => {
    const { call } = start()
    const { page } = (await call('POST /pages', { body: { title: 'Maths', body: 'x' } })) as {
      page: { id: string }
    }
    expect(await call('GET /pages')).toMatchObject({ pages: [{ id: page.id, title: 'Maths' }] })
    expect(await call('GET /page', { query: { id: page.id } })).toMatchObject({
      page: { title: 'Maths', body: 'x' },
    })
    expect(await call('PUT /page', { query: { id: page.id }, body: { body: 'y' } })).toMatchObject({
      page: { body: 'y' },
    })
    expect(await call('DELETE /page', { query: { id: page.id } })).toEqual({
      deleted: [page.id],
      pictures: [],
    })
    expect(await call('GET /page', { query: { id: page.id } })).toEqual({ page: null })
  })

  it('refuses a call without an id or with a bad body', async () => {
    const { call } = start()
    await expect(call('GET /page')).rejects.toThrow('id must name a page')
    await expect(call('POST /pages', { body: { title: 1 } })).rejects.toThrow('title')
    await expect(call('PUT /page', { query: { id: 'x' }, body: {} })).rejects.toThrow('nothing')
  })
})
