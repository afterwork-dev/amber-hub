import { afterEach, describe, expect, it, vi } from 'vitest'
import { notesApi } from '../notesApi'

function respondWith(data: unknown) {
  const fetch = vi.fn(async () => new Response(JSON.stringify({ success: true, data })))
  vi.stubGlobal('fetch', fetch)
  return fetch
}

const request = (fetch: ReturnType<typeof respondWith>) => {
  const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit]
  return { url, method: init.method, body: init.body ? JSON.parse(String(init.body)) : undefined }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('notesApi', () => {
  const api = notesApi('notes')

  it('lists pages', async () => {
    const fetch = respondWith({ pages: [{ id: 'a' }] })
    expect(await api.listPages()).toEqual([{ id: 'a' }])
    expect(request(fetch)).toEqual({ url: '/app-api/notes/pages', method: 'GET', body: undefined })
  })

  it('reads a page by id', async () => {
    const fetch = respondWith({ page: null })
    expect(await api.getPage('a b')).toBeNull()
    expect(request(fetch).url).toBe('/app-api/notes/page?id=a+b')
  })

  it('creates, changes and deletes a page', async () => {
    let fetch = respondWith({ page: { id: 'n' } })
    expect(await api.createPage({ parentId: null, title: 'T' })).toEqual({ id: 'n' })
    expect(request(fetch)).toEqual({
      url: '/app-api/notes/pages',
      method: 'POST',
      body: { parentId: null, title: 'T' },
    })

    fetch = respondWith({ page: { id: 'n', body: 'x' } })
    expect(await api.updatePage('n', { body: 'x' })).toEqual({ id: 'n', body: 'x' })
    expect(request(fetch)).toEqual({
      url: '/app-api/notes/page?id=n',
      method: 'PUT',
      body: { body: 'x' },
    })

    fetch = respondWith({ deleted: ['n', 'm'] })
    expect(await api.deletePage('n')).toEqual(['n', 'm'])
    expect(request(fetch).method).toBe('DELETE')
  })
})
