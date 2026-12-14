import { describe, expect, it } from 'vitest'
import { pagePath, parseNotesPath } from '../notesPath'

describe('parseNotesPath', () => {
  it('reads the start page, a page and a page being edited', () => {
    expect(parseNotesPath('/')).toEqual({ name: 'home' })
    expect(parseNotesPath('/n/abc')).toEqual({ name: 'page', id: 'abc', editing: false })
    expect(parseNotesPath('/n/abc/')).toEqual({ name: 'page', id: 'abc', editing: false })
    expect(parseNotesPath('/n/abc/edit')).toEqual({ name: 'page', id: 'abc', editing: true })
  })

  it('ignores the query and hash, and decodes the id', () => {
    expect(parseNotesPath('/n/a%20b?x=1#top')).toEqual({ name: 'page', id: 'a b', editing: false })
  })

  it('treats anything else as the start page', () => {
    expect(parseNotesPath('/n/')).toEqual({ name: 'home' })
    expect(parseNotesPath('/n/abc/history')).toEqual({ name: 'home' })
    expect(parseNotesPath('/elsewhere')).toEqual({ name: 'home' })
    expect(parseNotesPath('/n/%E0%A4%A')).toEqual({ name: 'home' })
  })
})

describe('pagePath', () => {
  it('builds the path parseNotesPath reads back', () => {
    expect(pagePath('abc')).toBe('/n/abc')
    expect(pagePath('abc', true)).toBe('/n/abc/edit')
    expect(parseNotesPath(pagePath('a/b?c'))).toEqual({ name: 'page', id: 'a/b?c', editing: false })
  })
})
