import { describe, expect, it } from 'vitest'
import type { AppManager, AppRouteHandler, RouteContext } from '@amber-hub/app-sdk/backend'
import init from '../index'
import manifest from '../../manifest.json'
import { memoryStorage } from './memoryStorage'

function start() {
  const routes = new Map<string, AppRouteHandler>()
  const appManager: AppManager = {
    storage: memoryStorage(),
    registerRoute(method, path, handler) {
      routes.set(`${method} ${path}`, handler as AppRouteHandler)
    },
    registerTool() {},
    registerFileAccess() {},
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
  return { routes, call }
}

describe('notes backend', () => {
  it('registers the page routes', () => {
    expect([...start().routes.keys()]).toEqual([
      'GET /status',
      'GET /pages',
      'POST /pages',
      'GET /page',
      'PUT /page',
      'DELETE /page',
    ])
  })

  it('reports its version', async () => {
    expect(await start().call('GET /status')).toEqual({ status: 'ok', version: manifest.version })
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
    expect(await call('DELETE /page', { query: { id: page.id } })).toEqual({ deleted: [page.id] })
    expect(await call('GET /page', { query: { id: page.id } })).toEqual({ page: null })
  })

  it('refuses a call without an id or with a bad body', async () => {
    const { call } = start()
    await expect(call('GET /page')).rejects.toThrow('id must name a page')
    await expect(call('POST /pages', { body: { title: 1 } })).rejects.toThrow('title')
    await expect(call('PUT /page', { query: { id: 'x' }, body: {} })).rejects.toThrow('nothing')
  })
})
