import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AppManager, ToolContext, ToolDefinition } from '@amber-hub/app-sdk/backend'
import { BODY_MAX_LENGTH, type PageSummary } from '../../shared/types'
import init from '../index'
import { createPage, getPage, listPages } from '../pages'
import { READ_MAX_LENGTH } from '../tools'
import { memoryStorage } from './memoryStorage'

const alice = { id: 'u1', username: 'alice' }
const bob = { id: 'u2', username: 'bob' }

let storage: ReturnType<typeof memoryStorage>
let tools: Map<string, ToolDefinition>

beforeEach(async () => {
  storage = memoryStorage()
  tools = new Map()
  const appManager: AppManager = {
    storage,
    registerRoute() {},
    registerTool(tool) {
      tools.set(tool.name, tool as ToolDefinition)
    },
    registerFileAccess() {},
  }
  await init(appManager)
})

async function call(name: string, input: unknown = {}, user = alice) {
  return (await tools.get(name)!.handler({ user, input } as ToolContext)) as {
    page: PageSummary & { body?: string }
    pages: PageSummary[]
    nextOffset?: number
    error?: string
  }
}

function newPage(title: string, body = '', user = alice) {
  return createPage(storage, user, { parentId: null, title, body })
}

async function bodyOf(id: string) {
  return (await getPage(storage, alice, id))?.body
}

describe('notes tools', () => {
  it('publishes tools to read, add and change pages, and says which may overwrite', () => {
    expect([...tools.values()].map((tool) => [tool.name, tool.annotations])).toEqual([
      ['list-pages', { readOnlyHint: true }],
      ['read-page', { readOnlyHint: true }],
      ['add-page', { destructiveHint: false }],
      ['update-page', { destructiveHint: true }],
      ['edit-page', { destructiveHint: true }],
    ])
  })

  it('answers any id that is not one of the caller’s pages the same way', async () => {
    const { id } = await newPage('Bob', 'secret', bob)
    for (const page of ['missing', id]) {
      const answers = [
        await call('read-page', { id: page }),
        await call('update-page', { id: page, title: 'Mine' }),
        await call('edit-page', { id: page, oldText: 'secret', newText: '' }),
      ]
      for (const answer of answers) {
        expect(answer).toEqual({ error: expect.stringContaining('no page with this id') })
      }
    }
    expect(await getPage(storage, bob, id)).toMatchObject({ title: 'Bob', body: 'secret' })
  })

  it('passes on a failure the client can’t correct', async () => {
    const { id } = await newPage('Maths')
    vi.spyOn(storage, 'query').mockRejectedValue(new Error('down'))
    await expect(call('list-pages')).rejects.toThrow('down')
    await expect(call('read-page', { id })).rejects.toThrow('down')
    await expect(call('update-page', { id, title: 'x' })).rejects.toThrow('down')
  })
})

describe('list-pages', () => {
  it('lists the caller’s pages without their text', async () => {
    const maths = await newPage('Maths', 'long text')
    await newPage('Bob', '', bob)
    const { pages } = await call('list-pages')
    expect(pages).toEqual([
      { id: maths.id, parentId: null, title: 'Maths', order: 0, updatedAt: maths.updatedAt },
    ])
  })
})

describe('read-page', () => {
  it('returns the page with its text', async () => {
    const { id } = await newPage('Maths', '# Sets')
    expect(await call('read-page', { id })).toEqual({
      page: expect.objectContaining({ id, title: 'Maths', body: '# Sets' }),
    })
  })

  it.each([
    ['at a line break', `${'x'.repeat(99)}\n`.repeat(1200) + 'end'],
    ['anywhere when there is none', 'x'.repeat(BODY_MAX_LENGTH)],
  ])('returns a long text in parts, cut %s', async (_where, body) => {
    const { id } = await newPage('Long', body)
    const parts: string[] = []
    let offset: number | undefined
    do {
      const { page, nextOffset } = await call('read-page', { id, offset })
      expect(page.body!.length).toBeLessThanOrEqual(READ_MAX_LENGTH)
      parts.push(page.body!)
      offset = nextOffset
    } while (offset !== undefined)

    expect(parts.length).toBeGreaterThan(2)
    expect(parts.join('')).toBe(body)
    if (body.includes('\n')) {
      expect(parts.slice(0, -1).every((part) => part.endsWith('\n'))).toBe(true)
    }
  })
})

describe('add-page', () => {
  it('adds a page, under another one when asked, and answers without its text', async () => {
    const { page: maths } = await call('add-page', { title: 'Maths' })
    const { page: sets } = await call('add-page', { title: 'Sets', body: 'x', parentId: maths.id })
    expect(maths).toMatchObject({ title: 'Maths', parentId: null })
    expect(sets).toMatchObject({ title: 'Sets', parentId: maths.id })
    expect(sets).not.toHaveProperty('body')
    expect(await bodyOf(sets.id)).toBe('x')
  })

  it('keeps the order of pages added at the same time', async () => {
    const titles = ['One', 'Two', 'Three', 'Four']
    await Promise.all(titles.map((title) => call('add-page', { title })))
    const pages = await listPages(storage, alice)
    expect(pages.sort((a, b) => a.order - b.order).map((page) => page.title)).toEqual(titles)
    expect(new Set(pages.map((page) => page.order)).size).toBe(titles.length)
  })

  it('says what’s wrong with a parent that isn’t the caller’s', async () => {
    const { id } = await newPage('Bob', '', bob)
    expect(await call('add-page', { title: 'x', parentId: id })).toEqual({
      error: expect.stringContaining('parentId'),
    })
    expect(await listPages(storage, alice)).toEqual([])
  })
})

describe('update-page', () => {
  it('changes the title or the text and leaves the other', async () => {
    const { id } = await newPage('Maths', 'old')
    const { page } = await call('update-page', { id, title: 'Algebra' })
    expect(page).toMatchObject({ id, title: 'Algebra' })
    expect(page).not.toHaveProperty('body')
    expect(await bodyOf(id)).toBe('old')

    await call('update-page', { id, body: 'new' })
    expect(await getPage(storage, alice, id)).toMatchObject({ title: 'Algebra', body: 'new' })
  })

  it('says so when there is nothing to change', async () => {
    const { id } = await newPage('Maths')
    expect(await call('update-page', { id })).toEqual({
      error: expect.stringContaining('nothing to change'),
    })
  })
})

describe('edit-page', () => {
  it('replaces the one place that matches, taking the new text literally', async () => {
    const { id } = await newPage('Prices', 'Tea: 2\nCoffee: 3\n')
    await call('edit-page', { id, oldText: 'Coffee: 3', newText: 'Coffee: $& $1' })
    expect(await bodyOf(id)).toBe('Tea: 2\nCoffee: $& $1\n')
    await call('edit-page', { id, oldText: 'Tea: 2\n', newText: '' })
    expect(await bodyOf(id)).toBe('Coffee: $& $1\n')
  })

  it('changes nothing when the text is missing or there more than once', async () => {
    const { id } = await newPage('Echo', 'aaa')
    expect((await call('edit-page', { id, oldText: 'b', newText: '' })).error).toMatch(/not in/)
    expect((await call('edit-page', { id, oldText: 'aa', newText: '' })).error).toMatch(/more than/)
    expect(await bodyOf(id)).toBe('aaa')
  })

  it('refuses a change that makes the text too long', async () => {
    const { id } = await newPage('Long', `${'x'.repeat(BODY_MAX_LENGTH - 1)}y`)
    expect((await call('edit-page', { id, oldText: 'y', newText: 'yy' })).error).toMatch(/at most/)
  })

  it('keeps every one of several edits sent at once', async () => {
    const { id } = await newPage('List', 'a b c')
    await Promise.all([
      call('edit-page', { id, oldText: 'a', newText: 'A' }),
      call('edit-page', { id, oldText: 'missing', newText: '' }),
      call('edit-page', { id, oldText: 'b', newText: 'B' }),
      call('edit-page', { id, oldText: 'c', newText: 'C' }),
    ])
    expect(await bodyOf(id)).toBe('A B C')
  })
})
