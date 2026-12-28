import { describe, expect, it } from 'vitest'
import type { PageSummary } from '../../shared/types'
import { ancestorsOf, buildTree, descendantsOf, filterPages, pageTitle } from '../pageTree'

const page = (id: string, title: string, parentId: string | null = null, order = 0) =>
  ({ id, title, parentId, order, updatedAt: '' }) satisfies PageSummary

const pages: PageSummary[] = [
  page('reading', 'Reading list', null, 1),
  page('maths', 'Mathématiques', null, 0),
  page('analysis', 'Analysis', 'maths', 1),
  page('algebra', 'Algebra', 'maths', 0),
  page('groups', 'Groups and rings', 'algebra', 0),
  page('blank', '', 'maths', 2),
]

describe('pageTitle', () => {
  it('names an untitled page', () => {
    expect(pageTitle({ title: '' })).toBe('Untitled')
    expect(pageTitle({ title: 'Maths' })).toBe('Maths')
  })
})

describe('buildTree', () => {
  it('nests pages under their parents, siblings in order', () => {
    expect(buildTree(pages)).toEqual([
      {
        id: 'maths',
        label: 'Mathématiques',
        children: [
          {
            id: 'algebra',
            label: 'Algebra',
            children: [{ id: 'groups', label: 'Groups and rings' }],
          },
          { id: 'analysis', label: 'Analysis' },
          { id: 'blank', label: 'Untitled' },
        ],
      },
      { id: 'reading', label: 'Reading list' },
    ])
  })

  it('orders siblings with the same order by title, and lifts orphans to the top', () => {
    const tree = buildTree([page('b', 'Beta'), page('a', 'Alpha'), page('o', 'Orphan', 'gone', 5)])
    expect(tree.map((item) => item.label)).toEqual(['Alpha', 'Beta', 'Orphan'])
  })

  it('survives a loop of parents', () => {
    expect(buildTree([page('a', 'A', 'b'), page('b', 'B', 'a')])).toEqual([])
  })
})

describe('ancestorsOf and descendantsOf', () => {
  it('lists the pages above, top first, and every page below', () => {
    expect(ancestorsOf(pages, 'groups').map((p) => p.id)).toEqual(['maths', 'algebra'])
    expect(ancestorsOf(pages, 'maths')).toEqual([])
    expect(ancestorsOf(pages, 'missing')).toEqual([])
    expect(descendantsOf(pages, 'maths').map((p) => p.id)).toEqual([
      'algebra',
      'analysis',
      'blank',
      'groups',
    ])
    expect(descendantsOf(pages, 'reading')).toEqual([])
  })

  it('stops at a loop', () => {
    const loop = [page('a', 'A', 'b'), page('b', 'B', 'a')]
    expect(ancestorsOf(loop, 'a').map((p) => p.id)).toEqual(['b'])
    expect(descendantsOf(loop, 'a').map((p) => p.id)).toEqual(['b'])
  })
})

describe('filterPages', () => {
  it('finds titles holding every word, ignoring case and accents, with where they sit', () => {
    expect(filterPages(pages, 'mathematiques')).toEqual([{ id: 'maths', label: 'Mathématiques' }])
    expect(filterPages(pages, '  RINGS groups ')).toEqual([
      { id: 'groups', label: 'Groups and rings', description: 'Mathématiques / Algebra' },
    ])
    expect(filterPages(pages, 'a').map((item) => item.id)).toEqual([
      'maths',
      'algebra',
      'groups',
      'analysis',
      'reading',
    ])
  })

  it('finds nothing for an empty query or no match', () => {
    expect(filterPages(pages, '   ')).toEqual([])
    expect(filterPages(pages, 'physics')).toEqual([])
  })
})
