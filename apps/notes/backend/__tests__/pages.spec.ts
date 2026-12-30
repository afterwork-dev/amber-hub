import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPage, deletePage, getPage, listPages, updatePage } from '../pages'
import { InvalidPageError } from '../validation'
import { memoryStorage } from './memoryStorage'

const alice = { id: 'alice' }
const bob = { id: 'bob' }

let storage: ReturnType<typeof memoryStorage>

beforeEach(() => {
  storage = memoryStorage()
  vi.useRealTimers()
})

const newPage = (title: string, parentId: string | null = null, body = '') =>
  createPage(storage, alice, { parentId, title, body })

describe('createPage', () => {
  it('stores the page and its text, and returns both', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-14T10:00:00Z') })
    const page = await newPage('Maths', null, '# Groups')
    expect(page).toEqual({
      id: expect.any(String),
      parentId: null,
      title: 'Maths',
      order: 0,
      updatedAt: '2026-12-14T10:00:00.000Z',
      body: '# Groups',
    })
    expect(await getPage(storage, alice, page.id)).toEqual(page)
  })

  it('puts a new page last among its siblings', async () => {
    const maths = await newPage('Maths')
    const reading = await newPage('Reading')
    const algebra = await newPage('Algebra', maths.id)
    const analysis = await newPage('Analysis', maths.id)
    expect([maths.order, reading.order]).toEqual([0, 1])
    expect([algebra.order, analysis.order]).toEqual([0, 1])
    expect([algebra.parentId, analysis.parentId]).toEqual([maths.id, maths.id])
  })

  it('refuses a parent that is missing or someone else’s', async () => {
    const bobs = await createPage(storage, bob, { parentId: null, title: 'Bob', body: '' })
    await expect(newPage('Nope', 'missing')).rejects.toThrow(InvalidPageError)
    await expect(newPage('Nope', bobs.id)).rejects.toThrow('parentId is not one of your pages')
  })
})

describe('listPages', () => {
  it('lists only the caller’s pages, without their text', async () => {
    await newPage('Maths', null, 'long text')
    await createPage(storage, bob, { parentId: null, title: 'Bob', body: '' })
    const pages = await listPages(storage, alice)
    expect(pages.map((page) => page.title)).toEqual(['Maths'])
    expect(pages[0]).not.toHaveProperty('body')
  })
})

describe('getPage', () => {
  it('is null for a missing page or someone else’s', async () => {
    const bobs = await createPage(storage, bob, { parentId: null, title: 'Bob', body: 'secret' })
    expect(await getPage(storage, alice, 'missing')).toBeNull()
    expect(await getPage(storage, alice, bobs.id)).toBeNull()
  })

  it('reads a page whose text record is missing as empty', async () => {
    const page = await newPage('Maths', null, 'text')
    storage.collections.get('page-bodies')!.clear()
    expect((await getPage(storage, alice, page.id))?.body).toBe('')
  })
})

describe('updatePage', () => {
  it('changes the title, the text or both, and moves updatedAt', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-14T10:00:00Z') })
    const page = await newPage('Maths', null, 'old')
    vi.setSystemTime(new Date('2026-12-14T11:00:00Z'))

    const renamed = await updatePage(storage, alice, page.id, { title: 'Mathematics' })
    expect(renamed).toMatchObject({ title: 'Mathematics', body: 'old' })
    expect(renamed?.updatedAt).toBe('2026-12-14T11:00:00.000Z')

    const rewritten = await updatePage(storage, alice, page.id, { body: 'new' })
    expect(rewritten).toMatchObject({ title: 'Mathematics', body: 'new', order: 0 })
    expect(await getPage(storage, alice, page.id)).toEqual(rewritten)
    expect(storage.collections.get('page-bodies')!.size).toBe(1)
  })

  it('writes a fresh text record when the old one is missing', async () => {
    const page = await newPage('Maths', null, 'text')
    storage.collections.get('page-bodies')!.clear()
    await updatePage(storage, alice, page.id, { body: 'again' })
    expect((await getPage(storage, alice, page.id))?.body).toBe('again')
  })

  it('is null for a missing page or someone else’s, and changes nothing', async () => {
    const bobs = await createPage(storage, bob, { parentId: null, title: 'Bob', body: 'x' })
    expect(await updatePage(storage, alice, 'missing', { title: 'A' })).toBeNull()
    expect(await updatePage(storage, alice, bobs.id, { body: 'mine now' })).toBeNull()
    expect((await getPage(storage, bob, bobs.id))?.body).toBe('x')
  })
})

describe('deletePage', () => {
  it('deletes the page, every page under it and their text, deepest first', async () => {
    const maths = await newPage('Maths', null, 'a')
    const algebra = await newPage('Algebra', maths.id, 'b')
    const groups = await newPage('Groups', algebra.id, 'c')
    const analysis = await newPage('Analysis', maths.id)
    const reading = await newPage('Reading', null, 'keep')
    const removed: string[] = []
    const remove = storage.remove.bind(storage)
    storage.remove = async (name, id) => {
      if (name === 'pages') removed.push(id)
      return remove(name, id)
    }

    const result = await deletePage(storage, alice, maths.id)

    expect(result.deleted).toEqual([maths.id, algebra.id, analysis.id, groups.id])
    expect(removed).toEqual([groups.id, analysis.id, algebra.id, maths.id])
    expect((await listPages(storage, alice)).map((page) => page.id)).toEqual([reading.id])
    const bodies = await storage.query('page-bodies', {})
    expect(bodies.map((body) => body.pageId)).toEqual([reading.id])
  })

  it('deletes nothing for a missing page or someone else’s', async () => {
    const bobs = await createPage(storage, bob, { parentId: null, title: 'Bob', body: '' })
    expect(await deletePage(storage, alice, 'missing')).toEqual({ deleted: [], pictures: [] })
    expect(await deletePage(storage, alice, bobs.id)).toEqual({ deleted: [], pictures: [] })
    expect(await listPages(storage, bob)).toHaveLength(1)
  })

  it('returns the pictures that only the deleted pages showed', async () => {
    const picture = (n: number) => `/resources/notes/files/${String(n).repeat(24)}`
    const maths = await newPage('Maths', null, `![a](${picture(1)}) ![b](${picture(2)})`)
    await newPage('Algebra', maths.id, `![c](${picture(3)}) ![a again](${picture(1)})`)
    await newPage('Reading', null, `![b elsewhere](${picture(2)})`)

    const { pictures } = await deletePage(storage, alice, maths.id)
    expect(pictures.sort()).toEqual(['1'.repeat(24), '3'.repeat(24)])
  })

  it('treats records already gone as deleted, but passes on other failures', async () => {
    const page = await newPage('Maths', null, 'a')
    const remove = storage.remove.bind(storage)
    storage.remove = async (name, id) => {
      await remove(name, id)
      if (name === 'page-bodies') await remove(name, id) // a second delete finds nothing
    }
    expect((await deletePage(storage, alice, page.id)).deleted).toEqual([page.id])

    const other = await newPage('Reading')
    storage.remove = async () => {
      throw new Error('database down')
    }
    await expect(deletePage(storage, alice, other.id)).rejects.toThrow('database down')
  })
})
