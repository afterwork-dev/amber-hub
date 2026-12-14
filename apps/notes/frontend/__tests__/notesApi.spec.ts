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

    fetch = respondWith({ deleted: ['n', 'm'], pictures: [] })
    expect(await api.deletePage('n')).toEqual(['n', 'm'])
    expect(request(fetch).method).toBe('DELETE')
  })

  it('deletes the pictures only the deleted pages showed, shrugging off failures', async () => {
    const fetch = vi.fn(async (url: string, init?: RequestInit) =>
      init?.method === 'DELETE' && url.includes('/files/p2')
        ? new Response('down', { status: 503 })
        : new Response(
            JSON.stringify({ success: true, data: { deleted: ['n'], pictures: ['p1', 'p2'] } }),
          ),
    )
    vi.stubGlobal('fetch', fetch)
    expect(await api.deletePage('n')).toEqual(['n'])
    expect(fetch.mock.calls.map(([url, init]) => `${init?.method} ${url}`)).toEqual([
      'DELETE /app-api/notes/page?id=n',
      'DELETE /resources/notes/files/p1',
      'DELETE /resources/notes/files/p2',
    ])
  })

  it('uploads a picture and gives its address', async () => {
    const fetch = respondWith({ id: 'p1', url: '/resources/notes/files/p1' })
    const file = new File(['x'], 'chart.png', { type: 'image/png' })
    expect(await api.uploadPicture(file)).toBe('/resources/notes/files/p1')
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('/resources/notes/files?name=chart.png')
    expect(init.body).toBe(file)
  })
})
