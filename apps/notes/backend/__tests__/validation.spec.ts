import { describe, expect, it } from 'vitest'
import { BODY_MAX_LENGTH, TITLE_MAX_LENGTH } from '../../shared/types'
import { requireId, validateNewPage, validatePageChanges } from '../validation'

describe('validateNewPage', () => {
  it('fills in a top-level, empty page and trims the title', () => {
    expect(validateNewPage({})).toEqual({ parentId: null, title: '', body: '' })
    expect(validateNewPage({ parentId: 'p1', title: '  Maths ', body: ' # x\n' })).toEqual({
      parentId: 'p1',
      title: 'Maths',
      body: ' # x\n',
    })
  })

  it('refuses anything that is not a page', () => {
    expect(() => validateNewPage(null)).toThrow('must be an object')
    expect(() => validateNewPage([])).toThrow('must be an object')
    expect(() => validateNewPage({ userId: 'x' })).toThrow('unknown fields: userId')
    expect(() => validateNewPage({ parentId: 3 })).toThrow('parentId')
    expect(() => validateNewPage({ parentId: '' })).toThrow('parentId')
    expect(() => validateNewPage({ title: 5 })).toThrow('title must be text')
    expect(() => validateNewPage({ body: {} })).toThrow('body must be text')
  })

  it('caps the title and the text', () => {
    expect(validateNewPage({ title: 'a'.repeat(TITLE_MAX_LENGTH) }).title).toHaveLength(200)
    expect(() => validateNewPage({ title: 'a'.repeat(TITLE_MAX_LENGTH + 1) })).toThrow('at most')
    expect(() => validateNewPage({ body: 'a'.repeat(BODY_MAX_LENGTH + 1) })).toThrow('at most')
  })
})

describe('validatePageChanges', () => {
  it('passes on only the fields sent', () => {
    expect(validatePageChanges({ title: ' New ' })).toEqual({ title: 'New' })
    expect(validatePageChanges({ body: '' })).toEqual({ body: '' })
    expect(validatePageChanges({ title: 'A', body: 'B' })).toEqual({ title: 'A', body: 'B' })
  })

  it('refuses an empty change and unknown fields', () => {
    expect(() => validatePageChanges({})).toThrow('nothing to change')
    expect(() => validatePageChanges({ parentId: 'x' })).toThrow('unknown fields: parentId')
  })
})

describe('requireId', () => {
  it('needs a non-empty id', () => {
    expect(requireId({ id: 'p1' })).toBe('p1')
    expect(() => requireId({})).toThrow('id must name a page')
    expect(() => requireId({ id: ' ' })).toThrow('id must name a page')
  })
})
