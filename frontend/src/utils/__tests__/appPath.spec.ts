import { describe, expect, it } from 'vitest'
import { appPathFrom, hubPathFor } from '../appPath'

describe('appPathFrom', () => {
  it('is everything after /apps/{appId}, starting with a slash', () => {
    expect(appPathFrom('/apps/notes', 'notes')).toBe('/')
    expect(appPathFrom('/apps/notes/', 'notes')).toBe('/')
    expect(appPathFrom('/apps/notes/n/42', 'notes')).toBe('/n/42')
  })

  it('keeps the query and hash, and the percent-encoding', () => {
    expect(appPathFrom('/apps/notes/n/42?edit=1#intro', 'notes')).toBe('/n/42?edit=1#intro')
    expect(appPathFrom('/apps/notes?q=tax', 'notes')).toBe('/?q=tax')
    expect(appPathFrom('/apps/notes/tag/a%20b', 'notes')).toBe('/tag/a%20b')
  })

  it("is the start page for an address that isn't the app's", () => {
    expect(appPathFrom('/settings', 'notes')).toBe('/')
  })
})

describe('hubPathFor', () => {
  it('puts the app path after /apps/{appId}', () => {
    expect(hubPathFor('notes', '/')).toBe('/apps/notes')
    expect(hubPathFor('notes', '/n/42')).toBe('/apps/notes/n/42')
    expect(hubPathFor('notes', '/n/42?edit=1')).toBe('/apps/notes/n/42?edit=1')
  })

  it("keeps the start page's query and hash on the app address itself", () => {
    expect(hubPathFor('notes', '/?q=tax')).toBe('/apps/notes?q=tax')
    expect(hubPathFor('notes', '/#top')).toBe('/apps/notes#top')
  })

  it('round-trips with appPathFrom', () => {
    for (const path of ['/', '/n/42', '/n/42?edit=1#x', '/?q=1']) {
      expect(appPathFrom(hubPathFor('notes', path), 'notes')).toBe(path)
    }
  })

  it('rejects a path without a leading slash', () => {
    expect(() => hubPathFor('notes', 'n/42')).toThrow(TypeError)
  })
})
